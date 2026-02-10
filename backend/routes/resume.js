const express = require('express');
const { reviewResume, getResumeHistory, getResumeReview } = require('../controllers/resumeController');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/resume/review
// @desc    Upload and analyze resume
// @access  Private
router.post('/review', auth, reviewResume);

// @route   GET /api/resume/history
// @desc    Get user's resume review history
// @access  Private
router.get('/history', auth, getResumeHistory);

// @route   GET /api/resume/:id
// @desc    Get specific resume review
// @access  Private
router.get('/:id', auth, getResumeReview);

module.exports = router;

