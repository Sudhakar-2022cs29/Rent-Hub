const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    numberOfDays: { type: Number, required: true, min: 1 },
    // Snapshots of the item's pricing at booking time, so a later price change
    // by the owner doesn't retroactively alter an existing booking.
    pricePerDay: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    securityDeposit: { type: Number, required: true, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'rejected'],
      default: 'pending',
    },
    // Human-friendly reference shown to customers (e.g. RN-261022-4F7K).
    bookingRef: { type: String, unique: true, sparse: true },
    // Cash on Delivery is the only payment method. "unpaid" is shown as
    // "Pending" until the owner/admin records that the cash was received.
    paymentMethod: { type: String, enum: ['cod'], default: 'cod' },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded'],
      default: 'unpaid',
    },
    cashReceivedAt: { type: Date },
    cashReceivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    contact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
    },
    fulfillment: { type: String, enum: ['delivery', 'pickup'], default: 'pickup' },
    deliveryAddress: { type: String, trim: true, default: '' },
    note: { type: String, trim: true, default: '', maxlength: 500 },
    cancelReason: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ item: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renter: 1 });
bookingSchema.index({ owner: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
