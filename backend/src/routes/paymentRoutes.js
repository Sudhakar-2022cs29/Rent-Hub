const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/authMiddleware');
const { createOrder, verifyPayment, getBookingPayments } = require('../controllers/paymentController');

const router = express.Router();

router.use(protect);

router.post('/create-order', [body('bookingId').isMongoId().withMessage('A valid booking is required')], validate, createOrder);

router.post(
  '/verify',
  [
    body('razorpay_order_id').notEmpty(),
    body('razorpay_payment_id').notEmpty(),
    body('razorpay_signature').notEmpty(),
  ],
  validate,
  verifyPayment
);

router.get('/booking/:bookingId', getBookingPayments);

module.exports = router;
