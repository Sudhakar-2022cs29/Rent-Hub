const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/authMiddleware');
const { createReview, getItemReviews, getBookingReview } = require('../controllers/reviewController');

const router = express.Router();

router.get('/item/:itemId', getItemReviews);

router.use(protect);

router.post(
  '/',
  [
    body('bookingId').isMongoId().withMessage('A valid booking is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment is too long'),
  ],
  validate,
  createReview
);

router.get('/booking/:bookingId', getBookingReview);

module.exports = router;
