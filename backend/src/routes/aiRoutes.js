const express = require('express');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = rateLimit;
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { generateListingDescription, chatWithAssistant } = require('../controllers/aiController');

const router = express.Router();

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user?._id || ipKeyGenerator(req.ip)),
  message: { success: false, message: 'Too many AI requests, please try again shortly', errors: [] },
});

const listingValidation = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Name must be 2-120 characters'),
  body('category').trim().isLength({ min: 2, max: 60 }).withMessage('Category must be 2-60 characters'),
  body('condition').isIn(['new', 'like-new', 'good', 'fair']).withMessage('Invalid condition'),
  body('specs').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).withMessage('Specs must be at most 500 characters'),
  body('pricePerDay').isFloat({ min: 0 }).withMessage('Price per day must be a positive number'),
  body('location').trim().isLength({ min: 2, max: 120 }).withMessage('Location must be 2-120 characters'),
];

const assistantValidation = [
  body('messages').isArray({ min: 1, max: 12 }).withMessage('Messages must be an array of 1-12 messages'),
  body('messages.*.role').isIn(['user', 'assistant']).withMessage('Only user and assistant roles are accepted'),
  body('messages.*.content')
    .isString()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Each message must be 1-2000 characters'),
];

router.use(protect, aiRateLimiter);

router.post('/listing-description', listingValidation, validate, generateListingDescription);
router.post('/assistant', assistantValidation, validate, chatWithAssistant);

module.exports = router;
