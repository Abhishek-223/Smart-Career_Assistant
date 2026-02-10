import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { testAPI, resumeAPI } from '../services/api';
import { 
  BookOpen, 
  FileText, 
  TrendingUp, 
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  Upload
} from 'lucide-react';
import TestModal from '../components/TestModal';
import ResumeReview from '../components/ResumeReview';
import TestResults from '../components/TestResults';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [testHistory, setTestHistory] = useState([]);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showResumeReview, setShowResumeReview] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const [testResponse, resumeResponse] = await Promise.all([
        testAPI.getTestHistory(),
        resumeAPI.getResumeHistory()
      ]);
      setTestHistory(testResponse.data.testHistory || []);
      setResumeHistory(resumeResponse.data.resumeHistory || []);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTestComplete = (results) => {
    setTestResults(results);
    setActiveTab('results');
    setShowTestModal(false);
    loadHistory(); // Refresh history
  };

  const handleResumeComplete = () => {
    // Keep the modal open so the user sees detailed analysis results
    // Only refresh history in the background
    loadHistory();
  };

  const stats = [
    {
      name: 'Tests Taken',
      value: testHistory.length,
      icon: BookOpen,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      name: 'Resume Reviews',
      value: resumeHistory.length,
      icon: FileText,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      name: 'Average Score',
      value: testHistory.length > 0 
        ? Math.round(testHistory.reduce((sum, test) => sum + (test.score / test.totalMarks * 100), 0) / testHistory.length)
        : 0,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Smart Career Assistant</h1>
              <p className="text-sm text-gray-600">Welcome back, {user?.name}</p>
            </div>
            <button
              onClick={logout}
              className="btn-secondary"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <div key={index} className="card">
              <div className="flex items-center">
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}{stat.name === 'Average Score' ? '%' : ''}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <nav className="flex space-x-8">
            {[
              { id: 'overview', name: 'Overview' },
              { id: 'tests', name: 'Tests' },
              { id: 'resumes', name: 'Resume Reviews' },
              { id: 'results', name: 'Test Results' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
                </div>
                <div className="space-y-3">
                  <button
                    onClick={() => setShowTestModal(true)}
                    className="w-full flex items-center justify-center px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
                  >
                    <Plus className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-gray-600">Take a New Test</span>
                  </button>
                  <button
                    onClick={() => setShowResumeReview(true)}
                    className="w-full flex items-center justify-center px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
                  >
                    <Upload className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-gray-600">Review Resume</span>
                  </button>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
                <div className="space-y-3">
                  {testHistory.slice(0, 3).map((test, index) => (
                    <div key={index} className="flex items-center justify-between py-2">
                      <div className="flex items-center">
                        <BookOpen className="h-4 w-4 text-blue-500 mr-2" />
                        <span className="text-sm text-gray-600">{test.templateId?.title}</span>
                      </div>
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-900">
                          {Math.round((test.score / test.totalMarks) * 100)}%
                        </span>
                        <CheckCircle className="h-4 w-4 text-green-500 ml-1" />
                      </div>
                    </div>
                  ))}
                  {testHistory.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">No recent activity</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tests' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">Test History</h3>
              <button
                onClick={() => setShowTestModal(true)}
                className="btn-primary"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Test
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {testHistory.map((test, index) => (
                <div key={index} className="card">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">{test.templateId?.title}</h4>
                      <p className="text-sm text-gray-600">
                        Completed on {new Date(test.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">
                        {Math.round((test.score / test.totalMarks) * 100)}%
                      </p>
                      <p className="text-sm text-gray-600">
                        {test.score}/{test.totalMarks} points
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {testHistory.length === 0 && (
                <div className="text-center py-12">
                  <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No tests taken yet</p>
                  <button
                    onClick={() => setShowTestModal(true)}
                    className="btn-primary mt-4"
                  >
                    Take Your First Test
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'resumes' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">Resume Reviews</h3>
              <button
                onClick={() => setShowResumeReview(true)}
                className="btn-primary"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Resume
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {resumeHistory.map((review, index) => (
                <div key={index} className="card">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">{review.fileName}</h4>
                      <p className="text-sm text-gray-600">
                        Reviewed on {new Date(review.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        {review.analysis?.strengths?.length || 0} strengths identified
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {resumeHistory.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No resume reviews yet</p>
                  <button
                    onClick={() => setShowResumeReview(true)}
                    className="btn-primary mt-4"
                  >
                    Upload Your First Resume
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'results' && testResults && (
          <TestResults results={testResults} />
        )}
      </div>

      {/* Modals */}
      {showTestModal && (
        <TestModal
          onClose={() => setShowTestModal(false)}
          onComplete={handleTestComplete}
        />
      )}

      {showResumeReview && (
        <ResumeReview
          onClose={() => setShowResumeReview(false)}
          onComplete={handleResumeComplete}
        />
      )}
    </div>
  );
};

export default Dashboard;
