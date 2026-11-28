const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const User = require('../models/User');
const Item = require('../models/Item');
const Booking = require('../models/Booking');

const paginate = async (Model, filter, req, populate = []) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 20, 100);

  let query = Model.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit);
  populate.forEach((p) => {
    query = query.populate(p);
  });

  const [items, total] = await Promise.all([query, Model.countDocuments(filter)]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
    ];
  }

  const { items: users, pagination } = await paginate(User, filter, req);
  res.json(new ApiResponse(200, { users, pagination }));
});

// PATCH /api/admin/users/:id
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  if (user._id.equals(req.user._id) && (req.body.isActive === false || req.body.role === 'user')) {
    throw new ApiError(400, 'You cannot deactivate or demote your own admin account');
  }

  if (req.body.isActive !== undefined) user.isActive = req.body.isActive;
  if (req.body.role !== undefined) user.role = req.body.role;

  await user.save();
  res.json(new ApiResponse(200, { user }, 'User updated'));
});

// GET /api/admin/items
const getItemsForModeration = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const { items, pagination } = await paginate(Item, filter, req, [
    { path: 'owner', select: 'name email' },
    { path: 'category', select: 'name' },
  ]);
  res.json(new ApiResponse(200, { items, pagination }));
});

// PATCH /api/admin/items/:id/approve
const approveItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Item not found');
  item.status = 'active';
  await item.save();
  res.json(new ApiResponse(200, { item }, 'Item approved'));
});

// PATCH /api/admin/items/:id/reject
const rejectItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Item not found');
  item.status = 'rejected';
  await item.save();
  res.json(new ApiResponse(200, { item }, 'Item rejected'));
});

// GET /api/admin/bookings
const getAllBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const { items: bookings, pagination } = await paginate(Booking, filter, req, [
    { path: 'item', select: 'title' },
    { path: 'renter', select: 'name email' },
    { path: 'owner', select: 'name email' },
  ]);
  res.json(new ApiResponse(200, { bookings, pagination }));
});

// GET /api/admin/analytics
const getAnalytics = asyncHandler(async (req, res) => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    newUsersThisWeek,
    itemsByStatus,
    bookingsByStatus,
    revenueAgg,
    recentBookingsCount,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    Item.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    // Cash on Delivery: count only bookings where cash was recorded as received.
    Booking.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, rental: { $sum: '$totalPrice' }, deposit: { $sum: '$securityDeposit' } } },
    ]),
    Booking.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
  ]);

  const toMap = (agg, keyField = '_id') =>
    agg.reduce((acc, row) => ({ ...acc, [row[keyField]]: row.count ?? row.total }), {});

  res.json(
    new ApiResponse(200, {
      users: { total: totalUsers, newThisWeek: newUsersThisWeek },
      items: { byStatus: toMap(itemsByStatus) },
      bookings: { byStatus: toMap(bookingsByStatus), newThisWeek: recentBookingsCount },
      revenue: { byType: revenueAgg[0] ? { rental: revenueAgg[0].rental, deposit: revenueAgg[0].deposit } : {} },
    })
  );
});

module.exports = {
  getUsers,
  updateUser,
  getItemsForModeration,
  approveItem,
  rejectItem,
  getAllBookings,
  getAnalytics,
};
