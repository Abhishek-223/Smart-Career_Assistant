const TestTemplate = require('../models/TestTemplate');
const TestInstance = require('../models/TestInstance');
const { generateTestQuestions } = require('../services/aiService');
const { validationResult } = require('express-validator');

const createTest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { role, difficulty = 'medium' } = req.body;

    // Generate questions using AI
    const questions = await generateTestQuestions(role, difficulty);

    // Create test template
    const testTemplate = new TestTemplate({
      title: `${role} Assessment`,
      role,
      difficulty,
      questions
    });

    await testTemplate.save();

    res.status(201).json({
      message: 'Test created successfully',
      testId: testTemplate._id,
      title: testTemplate.title,
      questionCount: questions.length
    });
  } catch (error) {
    console.error('Create test error:', error);
    res.status(500).json({ message: 'Failed to create test' });
  }
};

const startTest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Find test template
    const testTemplate = await TestTemplate.findById(id);
    if (!testTemplate) {
      return res.status(404).json({ message: 'Test not found' });
    }

    // Check if user already has an instance of this test
    let testInstance = await TestInstance.findOne({
      userId,
      templateId: id,
      status: 'in_progress'
    });

    if (!testInstance) {
      // Create new test instance
      testInstance = new TestInstance({
        userId,
        templateId: id,
        totalMarks: testTemplate.questions.reduce((sum, q) => sum + q.marks, 0)
      });
      await testInstance.save();
    }

    // Return randomized questions (without correct answers) and include stable original index
    const questions = testTemplate.questions.map((q, idx) => ({
      id: q._id,
      questionIndex: idx, // stable index in template
      text: q.text,
      options: q.options,
      marks: q.marks,
      negativeMarks: q.negativeMarks
    }));

    // Shuffle questions
    const shuffledQuestions = questions.sort(() => Math.random() - 0.5);

    res.json({
      testInstanceId: testInstance._id,
      title: testTemplate.title,
      questions: shuffledQuestions,
      totalQuestions: questions.length,
      totalMarks: testInstance.totalMarks
    });
  } catch (error) {
    console.error('Start test error:', error);
    res.status(500).json({ message: 'Failed to start test' });
  }
};

const submitTest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { testInstanceId, answers } = req.body;
    const userId = req.user._id;

    // Find test instance
    const testInstance = await TestInstance.findOne({
      _id: testInstanceId,
      userId,
      status: 'in_progress'
    }).populate('templateId');

    if (!testInstance) {
      return res.status(404).json({ message: 'Test instance not found' });
    }

    const template = testInstance.templateId;
    let totalScore = 0;
    const results = [];

    const normalize = (value) => (value ?? '').toString().trim().toLowerCase();
    const letterToIndex = (letter) => {
      const map = { a: 0, b: 1, c: 2, d: 3 };
      const key = normalize(letter);
      return map.hasOwnProperty(key) ? map[key] : null;
    };
    const resolveAnswerText = (raw, options) => {
      if (raw == null) return '';
      const idx = letterToIndex(raw);
      if (idx != null && Array.isArray(options) && options[idx] != null) {
        return options[idx];
      }
      return raw;
    };

    // Evaluate each answer
    for (let i = 0; i < answers.length; i++) {
      const answer = answers[i];
      const question = template.questions[answer.questionIndex];

      // Resolve potential letter-based answers ("A"/"B"/"C"/"D") to option text
      const userAnswerResolved = resolveAnswerText(answer.answer, question.options);
      const correctAnswerResolved = resolveAnswerText(question.correctAnswer, question.options);

      const isCorrect = normalize(userAnswerResolved) === normalize(correctAnswerResolved);
      let marksObtained = 0;

      if (isCorrect) {
        marksObtained = question.marks;
      } else {
        marksObtained = -question.negativeMarks;
      }

      totalScore += marksObtained;

      results.push({
        question: question.text,
        options: question.options,
        userAnswer: userAnswerResolved,
        correctAnswer: correctAnswerResolved,
        explanation: question.explanation,
        isCorrect,
        marksObtained
      });
    }

    // Update test instance
    testInstance.answers = answers;
    testInstance.score = Math.max(0, totalScore); // Ensure score doesn't go below 0
    testInstance.results = results;
    testInstance.status = 'completed';
    testInstance.submittedAt = new Date();

    await testInstance.save();

    res.json({
      message: 'Test submitted successfully',
      score: testInstance.score,
      totalMarks: testInstance.totalMarks,
      percentage: ((testInstance.score / testInstance.totalMarks) * 100).toFixed(2),
      results
    });
  } catch (error) {
    console.error('Submit test error:', error);
    res.status(500).json({ message: 'Failed to submit test' });
  }
};

const getTestHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const testHistory = await TestInstance.find({ userId, status: 'completed' })
      .populate('templateId', 'title role')
      .sort({ submittedAt: -1 })
      .select('score totalMarks submittedAt templateId');

    res.json({ testHistory });
  } catch (error) {
    console.error('Get test history error:', error);
    res.status(500).json({ message: 'Failed to get test history' });
  }
};

module.exports = {
  createTest,
  startTest,
  submitTest,
  getTestHistory
};

