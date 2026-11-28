const mongoose = require('mongoose');
const Item = require('../models/Item');
const Category = require('../models/Category');
const Booking = require('../models/Booking');
const { BLOCKING_STATUSES, rangesOverlap } = require('../utils/bookingHelpers');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const publicItem = (item) => ({
  _id: String(item._id),
  title: item.title,
  description: item.description,
  category: item.category?.name || '',
  subCategory: item.subCategory || '',
  pricePerDay: item.pricePerDay,
  securityDeposit: item.securityDeposit,
  location: item.location,
  condition: item.condition,
  averageRating: item.averageRating,
  numReviews: item.numReviews,
  image: item.images?.[0]?.url || '',
});

const searchItems = async ({ query = '', category = '', maxPricePerDay } = {}) => {
  const filter = { status: 'active' };

  if (Number.isFinite(maxPricePerDay)) filter.pricePerDay = { $lte: maxPricePerDay };

  if (category) {
    const cleanCategory = String(category).trim();
    if (mongoose.isValidObjectId(cleanCategory)) {
      filter.category = new mongoose.Types.ObjectId(cleanCategory);
    } else {
      const pattern = new RegExp(`^${escapeRegex(cleanCategory)}$`, 'i');
      const found = await Category.findOne({ $or: [{ name: pattern }, { slug: pattern }] }).select('_id');
      if (!found) return { items: [], total: 0 };
      filter.category = found._id;
    }
  }

  if (query) {
    const words = String(query)
      .trim()
      .split(/\s+/)
      .map(escapeRegex)
      .join('|');
    const pattern = new RegExp(words, 'i');
    filter.$or = ['title', 'description', 'location', 'subCategory'].map((field) => ({ [field]: pattern }));
  }

  const items = await Item.find(filter)
    .populate('category', 'name slug')
    .sort('-averageRating -createdAt')
    .limit(8)
    .lean();

  return { items: items.map(publicItem), total: items.length };
};

const getItem = async ({ itemId } = {}) => {
  if (!itemId || !mongoose.isValidObjectId(String(itemId))) return { error: 'Invalid item id' };

  const item = await Item.findOne({ _id: itemId, status: 'active' })
    .populate('category', 'name slug')
    .lean();

  if (!item) return { error: 'Item not found or unavailable' };
  return { item: publicItem(item) };
};

const checkAvailability = async ({ itemId, startDate, endDate } = {}) => {
  if (!itemId || !mongoose.isValidObjectId(String(itemId))) return { error: 'Invalid item id' };

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
    return { error: 'Provide valid start and end dates' };
  }

  const item = await Item.findOne({ _id: itemId, status: 'active' }).select('availability').lean();
  if (!item) return { error: 'Item not found or unavailable' };

  const bookings = await Booking.find({ item: itemId, status: { $in: BLOCKING_STATUSES } })
    .select('startDate endDate')
    .lean();

  const blockedRanges = [
    ...(item.availability || []).map((block) => ({ from: new Date(block.from), to: new Date(block.to) })),
    ...bookings.map((booking) => ({ from: new Date(booking.startDate), to: new Date(booking.endDate) })),
  ];

  const conflict = blockedRanges.find((range) => rangesOverlap(start, end, range.from, range.to));

  return {
    available: !conflict,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    reason: conflict ? 'Those dates overlap a blocked range' : null,
    blockedRanges: blockedRanges.slice(0, 10).map((range) => ({ from: range.from.toISOString(), to: range.to.toISOString() })),
  };
};

module.exports = { searchItems, getItem, checkAvailability, publicItem };
