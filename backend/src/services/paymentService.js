const getRazorpay = require('../config/razorpay');
const Payment = require('../models/Payment');

// Refunds every paid Payment for a booking (rental + deposit) and marks them
// refunded. Called from booking cancellation, and available standalone for
// admin-initiated refunds later.
const refundBookingPayments = async (bookingId) => {
  const payments = await Payment.find({ booking: bookingId, status: 'paid' });
  if (!payments.length) return [];

  const razorpay = getRazorpay();

  const results = await Promise.all(
    payments.map(async (payment) => {
      const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: Math.round(payment.amount * 100),
      });
      payment.status = 'refunded';
      payment.refundId = refund.id;
      await payment.save();
      return payment;
    })
  );

  return results;
};

module.exports = { refundBookingPayments };
