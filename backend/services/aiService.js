const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
const localNLP = require('./localNLP');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

function parseJsonFromText(text) {
  if (!text) throw new Error('Empty AI response');
  try {
    return JSON.parse(text);
  } catch (_) {
    // Try to strip Markdown code fences if present
    const fenced = text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    try {
      return JSON.parse(fenced);
    } catch (_) {
      // Try to locate first JSON object in the text
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        return JSON.parse(match[0]);
      }
      throw new Error('No valid JSON found in AI response');
    }
  }
}

function generateLocalFallbackQuestions(role, difficulty) {
  const baseQuestions = [
    {
      text: 'What is the purpose of the virtual DOM in React?',
      options: [
        'To directly manipulate the real DOM for every change',
        'To create a lightweight representation of the real DOM for faster diffing',
        'To enhance SEO by providing a server-only DOM',
        'To improve security by abstracting the DOM'
      ],
      correctAnswer: 'To create a lightweight representation of the real DOM for faster diffing',
      explanation: 'React updates a virtual DOM and efficiently syncs the real DOM with minimal operations.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'Which HTTP method is used to create or update a resource?',
      options: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      correctAnswer: 'POST',
      explanation: 'POST submits data to the server; GET retrieves, DELETE removes, and OPTIONS describes options.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'What does CSS Flexbox provide for layout design?',
      options: [
        'Control of alignment and distribution of items in a container',
        'A method for responsive images',
        'A tool for managing user events',
        'A technique for complex animations'
      ],
      correctAnswer: 'Control of alignment and distribution of items in a container',
      explanation: 'Flexbox is designed for arranging items in one dimension with flexible alignment.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'What is the primary purpose of async/await in JavaScript?',
      options: [
        'To handle synchronous operations more efficiently',
        'To simplify asynchronous code and make it more readable',
        'To perform complex math calculations',
        'To improve error handling in traditional functions'
      ],
      correctAnswer: 'To simplify asynchronous code and make it more readable',
      explanation: 'async/await provides a clearer syntax on top of Promises for async flows.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'How do you include an external JavaScript file in HTML?',
      options: [
        '<javascript src="app.js">',
        '<js include="app.js">',
        '<script src="app.js"></script>',
        '<link href="app.js">'
      ],
      correctAnswer: '<script src="app.js"></script>',
      explanation: 'Use the script tag with the src attribute to include external JS.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: "What does 'responsive design' refer to?",
      options: [
        'A site that works only on one device',
        'A site that adapts layout to different screens/devices',
        'A site with only high-quality images',
        'A site using only CSS for styling'
      ],
      correctAnswer: 'A site that adapts layout to different screens/devices',
      explanation: 'Responsive design adapts UI to various screen sizes for optimal UX.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'What is the purpose of event.preventDefault() in JS?',
      options: [
        'To prevent the default action of an event',
        'To stop propagation of an event',
        'To add a new event listener',
        'To remove an existing event listener'
      ],
      correctAnswer: 'To prevent the default action of an event',
      explanation: 'It stops the browser default behavior like form submit or link navigation.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'In React, what is the purpose of the useState hook?',
      options: [
        'To manage component state',
        'To handle asynchronous operations',
        'To perform DOM manipulations directly',
        'To define component props'
      ],
      correctAnswer: 'To manage component state',
      explanation: 'useState lets function components hold and update local state.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'A common way to handle authentication on the frontend is:',
      options: [
        'Store passwords in client code',
        'Using JSON Web Tokens (JWTs)',
        'Hardcoding credentials in the app',
        'Relying only on client-side validation'
      ],
      correctAnswer: 'Using JSON Web Tokens (JWTs)',
      explanation: 'JWTs allow stateless auth by passing signed tokens between client and server.',
      marks: 1,
      negativeMarks: 0.25
    },
    {
      text: 'Which of the following is NOT a JS framework/library?',
      options: ['React', 'Angular', 'Vue.js', 'HTML5'],
      correctAnswer: 'HTML5',
      explanation: 'HTML5 is a markup standard, not a JS framework or library.',
      marks: 1,
      negativeMarks: 0.25
    }
  ];

  // Optionally adjust difficulty by shuffling or selecting subset
  const shuffled = [...baseQuestions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 10);
}

const generateTestQuestions = async (role, difficulty = 'medium') => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const prompt = `
    Generate a comprehensive test with 10 multiple choice questions for the role: "${role}" with difficulty level: "${difficulty}".
    
    Return the response as a JSON object with the following structure:
    {
      "questions": [
        {
          "text": "Question text here",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": "Option A",
          "explanation": "Detailed explanation of why this is correct",
          "marks": 1,
          "negativeMarks": 0.25
        }
      ]
    }
    
    Make sure the questions are relevant to the role and test practical knowledge.
    Each question should have exactly 4 options (A, B, C, D).
    The correctAnswer should be one of the options.
    Provide clear, educational explanations.
    `;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json'
      }
    });
    const response = await result.response;
    const text = response.text();
    const questionsData = parseJsonFromText(text);
    return questionsData.questions;
  } catch (error) {
    console.error('Error generating test questions:', error);
    // Fallback to local questions so the flow can continue
    return generateLocalFallbackQuestions(role, difficulty);
  }
};

// New local analyzer that works without external API.
// Accepts either a local file path or a public URL, but prefers local for analysis.
const analyzeResume = async (fileUrlOrPath, options = {}) => {
  const { jobDescriptionText = '' } = options;
  try {
    // If a local path is provided use it directly, otherwise try to resolve uploads path from URL
    let localPath = fileUrlOrPath;
    if (/^https?:\/\//i.test(fileUrlOrPath)) {
      const fileName = path.basename(fileUrlOrPath);
      localPath = path.join(process.cwd(), 'uploads', 'resumes', fileName);
    }
    return await localNLP.analyze(localPath, jobDescriptionText);
  } catch (error) {
    console.error('Local NLP analysis failed:', error);
    throw new Error('Failed to analyze resume');
  }
};

module.exports = {
  generateTestQuestions,
  analyzeResume
};

