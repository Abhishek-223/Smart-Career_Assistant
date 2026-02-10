import React, { useState } from 'react';
import { X, Upload, FileText, CheckCircle, AlertCircle, TrendingUp, Target } from 'lucide-react';
import { resumeAPI } from '../services/api';

const ResumeReview = ({ onClose, onComplete }) => {
  const [step, setStep] = useState('upload'); // upload, analyzing, results
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Check file type
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(selectedFile.type)) {
        setError('Please upload a PDF, DOC, or DOCX file');
        return;
      }
      
      // Check file size (10MB limit)
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB');
        return;
      }
      
      setFile(selectedFile);
      setError('');
    }
  };

  const toArray = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter(Boolean).map(v => v.toString().trim()).filter(Boolean);
    // Split multiline or numbered/bulleted text into list items
    return val
      .toString()
      .split(/\r?\n+/)
      .map(s => s.replace(/^[-*•\d\.\)\s]+/, '').trim())
      .filter(Boolean);
  };

  const normalizeAnalysis = (raw) => {
    const a = raw || {};
    return {
      summary: (a.summary || '').toString().trim(),
      strengths: toArray(a.strengths),
      weaknesses: toArray(a.weaknesses),
      recommendedSkills: toArray(a.recommendedSkills),
      overallScore: typeof a.overallScore === 'number' ? a.overallScore : null,
      atsScore: typeof a.atsScore === 'number' ? a.atsScore : null,
      yearsOfExperience: typeof a.yearsOfExperience === 'number' ? a.yearsOfExperience : null,
      keywordsMatched: toArray(a.keywordsMatched),
      missingKeywords: toArray(a.missingKeywords),
      achievements: toArray(a.achievements),
      suggestions: toArray(a.suggestions),
      roles: toArray(a.roles),
      education: toArray(a.education),
      projects: toArray(a.projects)
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('resume', file);
      if (jobDescription.trim()) {
        formData.append('jobDescription', jobDescription.trim());
      }

      const response = await resumeAPI.reviewResume(formData);
      const normalized = normalizeAnalysis(response.data.analysis);
      setAnalysis(normalized);
      setStep('results');
      onComplete();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to analyze resume');
    } finally {
      setLoading(false);
    }
  };

  const getStrengthColor = (index) => {
    const colors = ['text-green-600 bg-green-100', 'text-blue-600 bg-blue-100', 'text-purple-600 bg-purple-100'];
    return colors[index % colors.length];
  };

  const getWeaknessColor = (index) => {
    const colors = ['text-orange-600 bg-orange-100', 'text-red-600 bg-red-100', 'text-yellow-600 bg-yellow-100'];
    return colors[index % colors.length];
  };

  const getSkillColor = (index) => {
    const colors = ['text-indigo-600 bg-indigo-100', 'text-pink-600 bg-pink-100', 'text-teal-600 bg-teal-100'];
    return colors[index % colors.length];
  };

  const hasKeywords =
    (analysis?.keywordsMatched?.length ?? 0) > 0 ||
    (analysis?.missingKeywords?.length ?? 0) > 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            {step === 'upload' && 'Resume Review'}
            {step === 'analyzing' && 'Analyzing Resume'}
            {step === 'results' && 'Analysis Results'}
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
          {step === 'upload' && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <FileText className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Upload Your Resume</h3>
                <p className="text-sm text-gray-600 mb-6">
                  Upload a PDF, DOC, or DOCX file to get AI-powered analysis
                </p>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors">
                <input
                  type="file"
                  id="resume-upload"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="resume-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <Upload className="h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-lg font-medium text-gray-900 mb-2">
                    {file ? file.name : 'Choose file or drag and drop'}
                  </p>
                  <p className="text-sm text-gray-600">
                    PDF, DOC, DOCX up to 10MB
                  </p>
                </label>
              </div>

              {/* Job Description Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Description (Optional)
                </label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  rows={4}
                  placeholder="Paste the job description here for targeted analysis..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Include job requirements to get personalized recommendations and keyword matching
                </p>
              </div>

              {file && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                    <span className="text-sm text-green-800">
                      {file.name} selected ({Math.round(file.size / 1024)} KB)
                    </span>
                  </div>
                </div>
              )}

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
                  disabled={!file || loading}
                  className="btn-primary"
                >
                  {loading ? 'Analyzing...' : 'Analyze Resume'}
                </button>
              </div>
            </form>
          )}

          {step === 'analyzing' && (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Analyzing Your Resume</h3>
              <p className="text-sm text-gray-600">
                Our AI is reviewing your resume and generating insights...
              </p>
            </div>
          )}

          {step === 'results' && analysis && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary</h3>
                <p className="text-gray-700 leading-relaxed">{analysis.summary}</p>
              </div>

              {/* At-a-glance Metrics */}
              {(analysis.overallScore != null || analysis.atsScore != null) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {analysis.overallScore != null && (
                    <div className="card text-center">
                      <p className="text-sm text-gray-600">Overall Score</p>
                      <p className="text-2xl font-bold text-gray-900 mb-2">{analysis.overallScore}%</p>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, analysis.overallScore))}%` }} />
                      </div>
                    </div>
                  )}
                  {analysis.atsScore != null && (
                    <div className="card text-center">
                      <p className="text-sm text-gray-600">ATS Score</p>
                      <p className="text-2xl font-bold text-gray-900 mb-2">{analysis.atsScore}%</p>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, analysis.atsScore))}%` }} />
                      </div>
                    </div>
                  )}
                  {analysis.yearsOfExperience != null && (
                    <div className="card text-center">
                      <p className="text-sm text-gray-600">Experience</p>
                      <p className="text-2xl font-bold text-gray-900">{analysis.yearsOfExperience}+ yrs</p>
                    </div>
                  )}
                </div>
              )}

              {/* Strengths */}
              <div className="card">
                <div className="flex items-center mb-4">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Strengths</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysis.strengths?.map((strength, index) => (
                    <div key={index} className={`p-3 rounded-lg ${getStrengthColor(index)}`}>
                      <p className="text-sm font-medium">{strength}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weaknesses */}
              <div className="card">
                <div className="flex items-center mb-4">
                  <AlertCircle className="h-5 w-5 text-orange-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Areas for Improvement</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysis.weaknesses?.map((weakness, index) => (
                    <div key={index} className={`p-3 rounded-lg ${getWeaknessColor(index)}`}>
                      <p className="text-sm font-medium">{weakness}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Skills */}
              <div className="card">
                <div className="flex items-center mb-4">
                  <Target className="h-5 w-5 text-blue-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Recommended Skills</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysis.recommendedSkills?.map((skill, index) => (
                    <div key={index} className={`p-3 rounded-lg ${getSkillColor(index)}`}>
                      <p className="text-sm font-medium">{skill}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Keywords */}
              {hasKeywords && (
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Keywords</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Matched</p>
                      <div className="flex flex-wrap gap-2">
                        {analysis.keywordsMatched?.length ? (
                          analysis.keywordsMatched.map((k, i) => (
                            <span key={i} className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 border border-green-200">{k}</span>
                          ))
                        ) : (
                          <span className="text-xs text-gray-500">No matched keywords</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Missing</p>
                      <div className="flex flex-wrap gap-2">
                        {analysis.missingKeywords?.length ? (
                          analysis.missingKeywords.map((k, i) => (
                            <span key={i} className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800 border border-red-200">{k}</span>
                          ))
                        ) : (
                          <span className="text-xs text-gray-500">No missing keywords</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Achievements and Suggestions */}
              {(analysis.achievements?.length || analysis.suggestions?.length) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysis.achievements?.length > 0 && (
                    <div className="card">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Achievements</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        {analysis.achievements.map((a, i) => (
                          <li key={i} className="text-sm text-gray-700">{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.suggestions?.length > 0 && (
                    <div className="card">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Suggestions</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        {analysis.suggestions.map((s, i) => (
                          <li key={i} className="text-sm text-gray-700">{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Roles / Education / Projects */}
              {(analysis.roles?.length || analysis.education?.length || analysis.projects?.length) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {analysis.roles?.length > 0 && (
                    <div className="card">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Suggested Roles</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        {analysis.roles.map((r, i) => (
                          <li key={i} className="text-sm text-gray-700">{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.education?.length > 0 && (
                    <div className="card">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Education</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        {analysis.education.map((e, i) => (
                          <li key={i} className="text-sm text-gray-700">{e}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.projects?.length > 0 && (
                    <div className="card">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Projects</h3>
                      <ul className="list-disc pl-5 space-y-1">
                        {analysis.projects.map((p, i) => (
                          <li key={i} className="text-sm text-gray-700">{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={onClose}
                  className="btn-primary"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumeReview;
