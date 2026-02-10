const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  recommendedSkills: [{ type: String }],
  summary: { type: String, required: true },
  // Extended optional fields for richer UI
  overallScore: { type: Number }, // 0-100
  atsScore: { type: Number }, // 0-100
  yearsOfExperience: { type: Number },
  keywordsMatched: [{ type: String }],
  missingKeywords: [{ type: String }],
  achievements: [{ type: String }],
  suggestions: [{ type: String }],
  roles: [{ type: String }],
  education: [{ type: String }],
  projects: [{ type: String }]
});

const resumeReviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  analysis: analysisSchema,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('ResumeReview', resumeReviewSchema);

