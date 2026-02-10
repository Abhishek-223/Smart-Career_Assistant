const express = require('express');
const { body } = require('express-validator');
const { createTest, startTest, submitTest, getTestHistory } = require('../controllers/testController');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/tests/create
// @desc    Create a new test
// @access  Private
router.post('/create', [
  auth,
  body('role').notEmpty().withMessage('Role is required'),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard']).withMessage('Invalid difficulty level')
], createTest);

// @route   POST /api/tests/:id/start
// @desc    Start a test
// @access  Private
router.post('/:id/start', auth, startTest);

// @route   POST /api/tests/submit
// @desc    Submit test answers
// @access  Private
router.post('/submit', [
  auth,
  body('testInstanceId').notEmpty().withMessage('Test instance ID is required'),
  body('answers').isArray().withMessage('Answers must be an array')
], submitTest);

// @route   GET /api/tests/history
// @desc    Get user's test history
// @access  Private
router.get('/history', auth, getTestHistory);

module.exports = router;

