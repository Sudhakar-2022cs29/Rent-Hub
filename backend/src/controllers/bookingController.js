const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const Booking = require('../models/Booking');
const Item = require('../models/Item');
const Review = require('../models/Review');
const { rangesOverlap, diffInDays, BLOCKING_STATUSES, syncBookingStatus, syncBookingStatuses } = require('../utils/bookingHelpers');
const crypto = require('crypto');
const {
  notifyBookingRequested,
  notifyBookingConfirmed,
  notifyBookingRejected,
  notifyBookingCancelled,
} = require('../utils/bookingNotifications');

const ITEM_POPULATE = { path: 'item', select: 'title images pricePerDay location' };
const RENTER_POPULATE = { path: 'renter', select: 'name email avatar' };
const OWNER_POPULATE = { path: 'owner', select: 'name email avatar' };

// e.g. RN-261022-4F7K — short enough to read out over the phone.
const generateBookingRef = () => {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 4);
  return `RN-${yy}${mm}${dd}-${suffix}`;
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
  const { itemId, startDate, endDate, contact, fulfillment = 'pickup', deliveryAddress = '', note = '' } = req.body;

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError(400, 'Invalid start or end date');
  }
  if (start < startOfToday()) throw new ApiError(400, 'Start date cannot be in the past');
  if (end <= start) throw new ApiError(400, 'End date must be after start date');
  if (fulfillment === 'delivery' && !deliveryAddress.trim()) {
    throw new ApiError(400, 'Delivery address is required for home delivery');
  }

  const item = await Item.findById(itemId).populate('owner', 'name email');
  if (!item || item.status !== 'active') throw new ApiError(404, 'Item not available for booking');

  if (item.owner.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot book your own item');
  }

  // Owner-defined blackout ranges.
  const blockedByOwner = item.availability.some((block) => rangesOverlap(start, end, block.from, block.to));
  if (blockedByOwner) throw new ApiError(409, 'Item is unavailable for the selected dates');

  // Existing confirmed/ongoing bookings.
  const conflicting = await Booking.findOne({
    item: itemId,
    status: { $in: BLOCKING_STATUSES },
    startDate: { $lt: end },
    endDate: { $gt: start },
  });
  if (conflicting) throw new ApiError(409, 'Item is already booked for part of the selected dates');

  // Guards against double-submits: same renter, same item, same dates, still active.
  const duplicate = await Booking.findOne({
    item: itemId,
    renter: req.user._id,
    startDate: start,
    endDate: end,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (duplicate) {
    throw new ApiError(409, `You already have a booking for these dates (${duplicate.bookingRef || 'pending request'})`);
  }

  const numberOfDays = diffInDays(start, end);
  const totalPrice = numberOfDays * item.pricePerDay;

  const booking = await Booking.create({
    item: itemId,
    renter: req.user._id,
    owner: item.owner,
    startDate: start,
    endDate: end,
    numberOfDays,
    pricePerDay: item.pricePerDay,
    totalPrice,
    securityDeposit: item.securityDeposit,
    bookingRef: generateBookingRef(),
    paymentMethod: 'cod',
    contact: { name: contact.name.trim(), phone: contact.phone.trim() },
    fulfillment,
    deliveryAddress: fulfillment === 'delivery' ? deliveryAddress.trim() : '',
    note: note.trim(),
  });

  notifyBookingRequested({ owner: item.owner, renter: req.user, item: { title: item.title }, startDate: start, endDate: end });

  res.status(201).json(new ApiResponse(201, { booking }, 'Booking request sent'));
});

// GET /api/bookings/earnings  (as owner)
const getEarningsSummary = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ owner: req.user._id });
  await syncBookingStatuses(bookings);

  const paidBookings = bookings.filter((b) => b.paymentStatus === 'paid');
  const totalEarnings = paidBookings.reduce((sum, b) => sum + b.totalPrice, 0);
  const completedEarnings = paidBookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const counts = bookings.reduce((acc, b) => ({ ...acc, [b.status]: (acc[b.status] || 0) + 1 }), {});

  res.json(
    new ApiResponse(200, {
      totalEarnings,
      completedEarnings,
      pendingEarnings: totalEarnings - completedEarnings,
      bookingCounts: counts,
    })
  );
});

// GET /api/bookings/mine  (as renter)
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ renter: req.user._id })
    .populate(ITEM_POPULATE)
    .populate(OWNER_POPULATE)
    .sort('-createdAt');
  await syncBookingStatuses(bookings);

  const reviewedBookingIds = new Set(
    (await Review.find({ reviewer: req.user._id }).select('booking')).map((r) => r.booking.toString())
  );
  const withReviewFlag = bookings.map((b) => ({ ...b.toObject(), hasReview: reviewedBookingIds.has(b._id.toString()) }));

  res.json(new ApiResponse(200, { bookings: withReviewFlag }));
});

// GET /api/bookings/incoming  (as owner)
const getIncomingBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ owner: req.user._id })
    .populate(ITEM_POPULATE)
    .populate(RENTER_POPULATE)
    .sort('-createdAt');
  await syncBookingStatuses(bookings);
  res.json(new ApiResponse(200, { bookings }));
});

// GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(ITEM_POPULATE).populate(RENTER_POPULATE).populate(OWNER_POPULATE);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isParticipant = booking.renter._id.equals(req.user._id) || booking.owner._id.equals(req.user._id);
  if (!isParticipant && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this booking');
  }

  await syncBookingStatus(booking);
  res.json(new ApiResponse(200, { booking }));
});

const assertOwnerAction = (booking, user) => {
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!booking.owner.equals(user._id) && user.role !== 'admin') {
    throw new ApiError(403, 'Only the item owner can perform this action');
  }
};

// PATCH /api/bookings/:id/accept  (owner)
const acceptBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('renter', 'name email').populate('item', 'title');
  assertOwnerAction(booking, req.user);

  if (booking.status !== 'pending') throw new ApiError(400, `Cannot accept a booking with status "${booking.status}"`);

  booking.status = 'confirmed';
  await booking.save();

  // Auto-reject other pending requests that overlap these now-confirmed dates.
  await Booking.updateMany(
    {
      item: booking.item._id,
      _id: { $ne: booking._id },
      status: 'pending',
      startDate: { $lt: booking.endDate },
      endDate: { $gt: booking.startDate },
    },
    { $set: { status: 'rejected', cancelReason: 'Item was booked for overlapping dates' } }
  );

  notifyBookingConfirmed(booking);

  res.json(new ApiResponse(200, { booking }, 'Booking confirmed'));
});

// PATCH /api/bookings/:id/reject  (owner)
const rejectBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('renter', 'name email').populate('item', 'title');
  assertOwnerAction(booking, req.user);

  if (booking.status !== 'pending') throw new ApiError(400, `Cannot reject a booking with status "${booking.status}"`);

  booking.status = 'rejected';
  booking.cancelReason = req.body?.reason || '';
  await booking.save();

  notifyBookingRejected(booking);

  res.json(new ApiResponse(200, { booking }, 'Booking rejected'));
});

// PATCH /api/bookings/:id/cancel  (renter)
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('owner', 'name email').populate('item', 'title');
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!booking.renter.equals(req.user._id)) throw new ApiError(403, 'Only the renter can cancel this booking');

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw new ApiError(400, `Cannot cancel a booking with status "${booking.status}"`);
  }

  if (booking.paymentStatus === 'paid') {
    throw new ApiError(400, 'Cash has already been received for this booking — please contact the owner to cancel');
  }

  booking.status = 'cancelled';
  booking.cancelReason = req.body?.reason || '';
  await booking.save();

  notifyBookingCancelled({ ...booking.toObject(), renter: req.user });

  res.json(new ApiResponse(200, { booking }, 'Booking cancelled'));
});

// PATCH /api/bookings/:id/cash-received  (owner or admin)
// Records that the Cash on Delivery payment was collected in person. Nothing
// is verified automatically — this is the owner's/admin's own confirmation.
const markCashReceived = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  assertOwnerAction(booking, req.user);
  await syncBookingStatus(booking);

  if (!['confirmed', 'ongoing', 'completed'].includes(booking.status)) {
    throw new ApiError(400, 'Cash can only be marked as received once the booking is confirmed');
  }
  if (booking.paymentStatus === 'paid') throw new ApiError(400, 'Cash is already marked as received');

  booking.paymentStatus = 'paid';
  booking.cashReceivedAt = new Date();
  booking.cashReceivedBy = req.user._id;
  await booking.save();

  res.json(new ApiResponse(200, { booking }, 'Cash marked as received'));
});

module.exports = {
  createBooking,
  markCashReceived,
  getEarningsSummary,
  getMyBookings,
  getIncomingBookings,
  getBookingById,
  acceptBooking,
  rejectBooking,
  cancelBooking,
};
