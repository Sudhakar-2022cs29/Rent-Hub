const crypto = require('crypto');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const getRazorpay = require('../config/razorpay');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

// POST /api/payments/create-order
const createOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!booking.renter.equals(req.user._id)) throw new ApiError(403, 'Only the renter can pay for this booking');
  if (booking.status !== 'confirmed') {
    throw new ApiError(400, 'Payment can only be made once the owner has confirmed the booking');
  }
  if (booking.paymentStatus === 'paid') throw new ApiError(400, 'This booking has already been paid for');

  const totalAmount = booking.totalPrice + booking.securityDeposit;

  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: Math.round(totalAmount * 100), // paise
    currency: 'INR',
    receipt: `booking_${booking._id}`,
    notes: { bookingId: String(booking._id) },
  });

  // Two ledger entries sharing one Razorpay order, so rental fee and deposit
  // can later be refunded/tracked independently.
  await Payment.create([
    { booking: booking._id, renter: req.user._id, type: 'rental', amount: booking.totalPrice, razorpayOrderId: order.id },
    { booking: booking._id, renter: req.user._id, type: 'deposit', amount: booking.securityDeposit, razorpayOrderId: order.id },
  ]);

  res.status(201).json(
    new ApiResponse(201, {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      booking: { id: booking._id, totalPrice: booking.totalPrice, securityDeposit: booking.securityDeposit },
    })
  );
});

// POST /api/payments/verify
const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    await Payment.updateMany({ razorpayOrderId: razorpay_order_id }, { $set: { status: 'failed' } });
    throw new ApiError(400, 'Payment verification failed — signature mismatch');
  }

  const payments = await Payment.find({ razorpayOrderId: razorpay_order_id });
  if (!payments.length) throw new ApiError(404, 'No payment record found for this order');

  await Payment.updateMany(
    { razorpayOrderId: razorpay_order_id },
    { $set: { status: 'paid', razorpayPaymentId: razorpay_payment_id, razorpaySignature: razorpay_signature } }
  );

  const booking = await Booking.findByIdAndUpdate(
    payments[0].booking,
    { $set: { paymentStatus: 'paid' } },
    { returnDocument: 'after' }
  );

  res.json(new ApiResponse(200, { booking }, 'Payment verified successfully'));
});

// GET /api/payments/booking/:bookingId
const getBookingPayments = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isParticipant = booking.renter.equals(req.user._id) || booking.owner.equals(req.user._id);
  if (!isParticipant && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view these payments');
  }

  const payments = await Payment.find({ booking: booking._id }).sort('createdAt');
  res.json(new ApiResponse(200, { payments }));
});

module.exports = { createOrder, verifyPayment, getBookingPayments };
