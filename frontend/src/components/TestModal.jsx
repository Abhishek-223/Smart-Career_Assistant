import React, { useState } from 'react';
import { X, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { testAPI } from '../services/api';

const TestModal = ({ onClose, onComplete }) => {
  const [step, setStep] = useState('create'); // create, test, submit
  const [formData, setFormData] = useState({
    role: '',
    difficulty: 'medium'
  });
  const [testData, setTestData] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(1800); // 30 minutes
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreateTest = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Create the test template
      const createResponse = await testAPI.createTest(formData);
      const created = createResponse.data; // { testId, title, ... }

      // Start the test instance immediately
      const startResponse = await testAPI.startTest(created.testId);

      // Merge base and start payloads
      const merged = { ...created, ...startResponse.data };
      setTestData(merged);

      setStep('test');
      setTimeLeft(1800); // Reset timer
      
      // Start timer
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleSubmitTest();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to start test');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerChange = (questionIndex, answer) => {
    setAnswers(prev => {
      const newAnswers = [...prev];
      newAnswers[questionIndex] = { questionIndex, answer };
      return newAnswers;
    });
  };

  const handleSubmitTest = async () => {
    setLoading(true);
    try {
      const response = await testAPI.submitTest({
        testInstanceId: testData.testInstanceId,
        answers: answers.filter(Boolean)
      });
      onComplete(response.data);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to submit test');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'hard': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            {step === 'create' && 'Create New Test'}
            {step === 'test' && 'Take Test'}
            {step === 'submit' && 'Test Complete'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {step === 'create' && (
            <form onSubmit={handleCreateTest} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Role
                </label>
                <input
                  type="text"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Software Engineer, Data Scientist, Marketing Manager"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Difficulty Level
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="input-field"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary"
                >
                  {loading ? 'Creating...' : 'Create & Start Test'}
                </button>
              </div>
            </form>
          )}

          {step === 'test' && testData && (
            <div className="space-y-6">
              {/* Test Info */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <h3 className="font-semibold text-gray-900">{testData.title}</h3>
                  <p className="text-sm text-gray-600">
                    {testData.questions?.length || 0} questions • {testData.totalMarks} total marks
                  </p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="h-4 w-4 mr-1" />
                    {formatTime(timeLeft)}
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(formData.difficulty)}`}>
                    {formData.difficulty}
                  </div>
                </div>
              </div>

              {/* Questions */}
              {testData.questions && testData.questions.length > 0 && (
                <div className="space-y-6">
                  {testData.questions.map((question, index) => (
                    <div key={index} className="card">
                      <div className="flex items-start justify-between mb-4">
                        <h4 className="font-medium text-gray-900">
                          Question {index + 1}
                        </h4>
                        <span className="text-sm text-gray-500">
                          {question.marks} mark{question.marks !== 1 ? 's' : ''}
                        </span>
                      </div>
                      
                      <p className="text-gray-700 mb-4">{question.text}</p>
                      
                      <div className="space-y-2">
                        {question.options.map((option, optionIndex) => (
                          <label key={optionIndex} className="flex items-center">
                            <input
                              type="radio"
                              name={`question-${index}`}
                              value={option}
                              checked={answers[question.questionIndex]?.answer === option}
                              onChange={() => handleAnswerChange(question.questionIndex, option)}
                              className="mr-3"
                            />
                            <span className="text-gray-700">{option}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between items-center pt-6 border-t">
                <div className="text-sm text-gray-600">
                  {answers.filter(Boolean).length} of {testData.questions?.length || 0} answered
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={onClose}
                    className="btn-secondary"
                  >
                    Cancel Test
                  </button>
                  <button
                    onClick={handleSubmitTest}
                    disabled={loading || answers.filter(Boolean).length === 0}
                    className="btn-primary"
                  >
                    {loading ? 'Submitting...' : 'Submit Test'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestModal;
