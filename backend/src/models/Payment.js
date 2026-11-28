const mongoose = require('mongoose');

// A booking produces two Payment records sharing one Razorpay order/payment —
// split so the rental fee and security deposit can be tracked and refunded
// independently (e.g. the deposit is refundable on cancellation, the rental
// fee may not be).
const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['rental', 'deposit'], required: true },
    amount: { type: Number, required: true, min: 0 }, // in rupees
    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String, default: '' },
    razorpaySignature: { type: String, default: '' },
    status: {
      type: String,
      enum: ['created', 'paid', 'failed', 'refunded'],
      default: 'created',
    },
    refundId: { type: String, default: '' },
  },
  { timestamps: true }
);

paymentSchema.index({ booking: 1 });
paymentSchema.index({ razorpayOrderId: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
