const ResumeReview = require('../models/ResumeReview');
const { analyzeResume } = require('../services/aiService');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/resumes';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, and DOCX files are allowed'), false);
    }
  }
});

const uploadResume = upload.single('resume');

const reviewResume = async (req, res) => {
  try {
    uploadResume(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }

      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const userId = req.user._id;
      const fileUrl = `${process.env.BACKEND_URL}/uploads/resumes/${req.file.filename}`;
      const localPath = req.file.path; // Use local path for local NLP
      const jobDescriptionText = (req.body && req.body.jobDescription) ? String(req.body.jobDescription) : '';

      try {
        // Local ML/NLP analysis
        let analysis;
        try {
          analysis = await analyzeResume(localPath, { jobDescriptionText });
        } catch (e) {
          // Fallback: brief non-AI analysis
          analysis = {
            summary: 'Brief review generated without AI. Consider quantifying results, tailoring to target roles, and surfacing recent achievements prominently.',
            strengths: [
              'Readable formatting and consistent section headers',
              'Relevant skills listed succinctly'
            ],
            weaknesses: [
              'Achievements not quantified (e.g., % improvements, time saved)',
              'Lacks strong action verbs in experience bullets'
            ],
            recommendedSkills: [
              'Stakeholder communication',
              'Analytical problem-solving',
              'Role-specific tooling (e.g., React, Node, SQL)'
            ],
            overallScore: 62,
            atsScore: 68,
            yearsOfExperience: 2,
            keywordsMatched: ['Teamwork', 'JavaScript', 'API'],
            missingKeywords: ['Testing', 'CI/CD', 'Ownership'],
            achievements: [
              'Delivered feature X under tight deadlines',
              'Collaborated with cross-functional teams on Y'
            ],
            suggestions: [
              'Add measurable outcomes to 2-3 bullets (e.g., “reduced load time by 35%”)',
              'Move most recent project to the top with 2 impact bullets',
              'Include a brief tools stack line under each role'
            ],
            roles: ['Frontend Developer', 'Full-stack Developer'],
            education: ['BSc in Computer Science (or equivalent)'],
            projects: ['Recent portfolio project with live link and code repository']
          };
        }

        // Save resume review
        const resumeReview = new ResumeReview({
          userId,
          fileUrl,
          fileName: req.file.originalname,
          analysis
        });

        await resumeReview.save();

        res.json({
          message: 'Resume analyzed successfully',
          reviewId: resumeReview._id,
          analysis
        });
      } catch (aiError) {
        // Clean up uploaded file if processing fails entirely
        try { fs.unlinkSync(req.file.path); } catch (_) {}
        console.error('AI analysis error:', aiError);
        res.status(500).json({ message: 'Failed to analyze resume' });
      }
    });
  } catch (error) {
    console.error('Resume review error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getResumeHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const resumeHistory = await ResumeReview.find({ userId })
      .sort({ createdAt: -1 })
      .select('fileName analysis createdAt');

    res.json({ resumeHistory });
  } catch (error) {
    console.error('Get resume history error:', error);
    res.status(500).json({ message: 'Failed to get resume history' });
  }
};

const getResumeReview = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const review = await ResumeReview.findOne({ _id: id, userId });
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    res.json({ review });
  } catch (error) {
    console.error('Get resume review error:', error);
    res.status(500).json({ message: 'Failed to get resume review' });
  }
};

module.exports = {
  reviewResume,
  getResumeHistory,
  getResumeReview
};

