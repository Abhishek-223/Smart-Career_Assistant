import React from 'react';
import { CheckCircle, XCircle, BookOpen, TrendingUp, Clock } from 'lucide-react';

const TestResults = ({ results }) => {
  if (!results) return null;

  const { score, totalMarks, percentage, results: questionResults } = results;

  const getScoreColor = (percentage) => {
    if (percentage >= 80) return 'text-green-600 bg-green-100';
    if (percentage >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getScoreIcon = (percentage) => {
    if (percentage >= 80) return CheckCircle;
    if (percentage >= 60) return TrendingUp;
    return XCircle;
  };

  const ScoreIcon = getScoreIcon(percentage);

  return (
    <div className="space-y-6">
      {/* Score Summary */}
      <div className="card">
        <div className="text-center">
          <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${getScoreColor(percentage)}`}>
            <ScoreIcon className="h-8 w-8" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Test Complete!</h3>
          <div className="flex items-center justify-center space-x-8 mb-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-gray-900">{percentage}%</p>
              <p className="text-sm text-gray-600">Score</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-gray-900">{score}</p>
              <p className="text-sm text-gray-600">Points</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-gray-900">{totalMarks}</p>
              <p className="text-sm text-gray-600">Total</p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Results */}
      <div className="card">
        <h4 className="text-lg font-semibold text-gray-900 mb-4">Question Review</h4>
        <div className="space-y-4">
          {questionResults.map((result, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center">
                  {result.isCorrect ? (
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500 mr-2" />
                  )}
                  <span className="font-medium text-gray-900">
                    Question {index + 1}
                  </span>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-medium ${
                    result.marksObtained > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {result.marksObtained > 0 ? '+' : ''}{result.marksObtained} marks
                  </span>
                </div>
              </div>
              
              <div className="mb-3">
                <p className="text-gray-700 mb-2">{result.question}</p>
              </div>

              {/* Quick summary of selected vs correct */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <div className={`p-2 rounded border ${result.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <p className="text-xs font-medium text-gray-600 mb-1">Your Answer</p>
                  <p className="text-sm text-gray-900">{result.userAnswer}</p>
                </div>
                <div className="p-2 rounded border bg-gray-50 border-gray-200">
                  <p className="text-xs font-medium text-gray-600 mb-1">Correct Answer</p>
                  <p className="text-sm text-gray-900">{result.correctAnswer}</p>
                </div>
              </div>

              {/* Options with ticks */}
              <div className="space-y-2">
                {result.options?.map((opt, idx) => {
                  const letters = ['A', 'B', 'C', 'D'];
                  const label = letters[idx] || String.fromCharCode(65 + idx);
                  const isUser = result.userAnswer?.trim().toLowerCase() === opt?.trim().toLowerCase();
                  const isCorrect = result.correctAnswer?.trim().toLowerCase() === opt?.trim().toLowerCase();
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-2 rounded border ${
                        isCorrect
                          ? 'bg-green-50 border-green-200'
                          : isUser
                            ? 'bg-red-50 border-red-200'
                            : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-semibold rounded-full bg-gray-200 text-gray-800">{label}</span>
                        <span className="text-gray-800">{opt}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {isUser && (
                          <span className="text-xs text-gray-600">Your choice</span>
                        )}
                        {isCorrect ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : isUser ? (
                          <XCircle className="h-5 w-5 text-red-600" />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="mt-3">
                <p className="text-sm font-medium text-gray-600 mb-1">Explanation:</p>
                <p className="text-sm text-gray-700 bg-blue-50 p-3 rounded border border-blue-200">
                  {result.explanation}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mx-auto mb-3">
            <CheckCircle className="h-6 w-6 text-green-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {questionResults.filter(r => r.isCorrect).length}
          </p>
          <p className="text-sm text-gray-600">Correct Answers</p>
        </div>
        
        <div className="card text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-lg mx-auto mb-3">
            <XCircle className="h-6 w-6 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {questionResults.filter(r => !r.isCorrect).length}
          </p>
          <p className="text-sm text-gray-600">Incorrect Answers</p>
        </div>
        
        <div className="card text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mx-auto mb-3">
            <BookOpen className="h-6 w-6 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {Math.round((questionResults.filter(r => r.isCorrect).length / questionResults.length) * 100)}%
          </p>
          <p className="text-sm text-gray-600">Accuracy</p>
        </div>
      </div>
    </div>
  );
};

export default TestResults;
