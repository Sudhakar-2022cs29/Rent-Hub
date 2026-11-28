const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/authMiddleware');
const {
  createBooking,
  markCashReceived,
  getEarningsSummary,
  getMyBookings,
  getIncomingBookings,
  getBookingById,
  acceptBooking,
  rejectBooking,
  cancelBooking,
} = require('../controllers/bookingController');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('itemId').isMongoId().withMessage('A valid item is required'),
    body('startDate').isISO8601().withMessage('A valid start date is required'),
    body('endDate').isISO8601().withMessage('A valid end date is required'),
    body('contact.name').trim().notEmpty().withMessage('Your name is required'),
    body('contact.phone')
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit mobile number'),
    body('fulfillment').optional().isIn(['delivery', 'pickup']).withMessage('Choose delivery or pickup'),
    body('deliveryAddress').optional().isString().isLength({ max: 500 }).withMessage('Address is too long'),
    body('note').optional().isString().isLength({ max: 500 }).withMessage('Note is too long'),
  ],
  validate,
  createBooking
);

router.get('/mine', getMyBookings);
router.get('/incoming', getIncomingBookings);
router.get('/earnings', getEarningsSummary);
router.get('/:id', getBookingById);
router.patch('/:id/accept', acceptBooking);
router.patch('/:id/reject', rejectBooking);
router.patch('/:id/cancel', cancelBooking);
router.patch('/:id/cash-received', markCashReceived);

module.exports = router;
