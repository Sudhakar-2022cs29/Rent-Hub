const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Item = require('../models/Item');
const { syncBookingStatus } = require('../utils/bookingHelpers');

const REVIEWER_POPULATE = { path: 'reviewer', select: 'name avatar' };

// Recomputes an item's averageRating/numReviews from its Review documents —
// called after every create so item cards/detail pages stay accurate.
const recalculateItemRating = async (itemId) => {
  const [stats] = await Review.aggregate([
    { $match: { item: itemId } },
    { $group: { _id: '$item', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  await Item.findByIdAndUpdate(itemId, {
    averageRating: stats ? Math.round(stats.average * 10) / 10 : 0,
    numReviews: stats ? stats.count : 0,
  });
};

// POST /api/reviews
const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!booking.renter.equals(req.user._id)) throw new ApiError(403, 'Only the renter can review this booking');

  await syncBookingStatus(booking);
  if (booking.status !== 'completed') {
    throw new ApiError(400, 'You can only review a booking once it is completed');
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) throw new ApiError(409, 'You have already reviewed this booking');

  const review = await Review.create({
    booking: booking._id,
    item: booking.item,
    owner: booking.owner,
    reviewer: req.user._id,
    rating,
    comment,
  });

  await recalculateItemRating(booking.item);

  res.status(201).json(new ApiResponse(201, { review }, 'Review submitted'));
});

// GET /api/reviews/item/:itemId
const getItemReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ item: req.params.itemId }).populate(REVIEWER_POPULATE).sort('-createdAt');
  res.json(new ApiResponse(200, { reviews }));
});

// GET /api/reviews/booking/:bookingId — lets the frontend know whether this
// booking has already been reviewed (and show the existing review if so).
const getBookingReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ booking: req.params.bookingId });
  res.json(new ApiResponse(200, { review }));
});

module.exports = { createReview, getItemReviews, getBookingReview };
