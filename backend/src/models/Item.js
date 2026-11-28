const mongoose = require('mongoose');

// `availability` holds owner-defined blackout ranges (e.g. "I'm away these
// dates"). Booking-driven unavailability is computed separately, against the
// Booking collection, once the booking feature exists.
const availabilityBlockSchema = new mongoose.Schema(
  {
    from: { type: Date, required: true },
    to: { type: Date, required: true },
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    subCategory: { type: String, trim: true, default: '' },
    pricePerDay: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, required: true, min: 0, default: 0 },
    images: { type: [imageSchema], default: [] },
    location: { type: String, required: true, trim: true },
    // Optional — only set when the owner shares precise coordinates (via
    // browser geolocation on the listing form). Powers "items near me"
    // search; items without it simply can't appear in a $near query.
    geoLocation: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] }, // [lng, lat]
    },
    condition: {
      type: String,
      enum: ['new', 'like-new', 'good', 'fair'],
      default: 'good',
    },
    // New listings go live immediately — admin moderation (approve/reject) is
    // still available for manual takedowns, but isn't required before a
    // listing is publicly visible.
    status: {
      type: String,
      enum: ['active', 'paused', 'pending', 'rejected'],
      default: 'active',
    },
    availability: { type: [availabilityBlockSchema], default: [] },
    averageRating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

itemSchema.index({ category: 1 });
itemSchema.index({ owner: 1 });
itemSchema.index({ location: 1 });
itemSchema.index({ title: 'text', description: 'text' });
itemSchema.index({ geoLocation: '2dsphere' });

module.exports = mongoose.model('Item', itemSchema);
