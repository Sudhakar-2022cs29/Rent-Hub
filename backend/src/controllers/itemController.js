const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const ApiFeatures = require('../utils/apiFeatures');
const Item = require('../models/Item');
const Booking = require('../models/Booking');
const cloudinary = require('../config/cloudinary');
const { BLOCKING_STATUSES } = require('../utils/bookingHelpers');

const OWNER_POPULATE = { path: 'owner', select: 'name avatar' };
const CATEGORY_POPULATE = { path: 'category', select: 'name slug icon' };

// Builds a GeoJSON Point from lat/lng form fields, or undefined if either is
// missing/invalid — coordinates are optional on an item.
const buildGeoLocation = (lat, lng) => {
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (Number.isNaN(latNum) || Number.isNaN(lngNum)) return undefined;
  return { type: 'Point', coordinates: [lngNum, latNum] };
};

// POST /api/items
const createItem = asyncHandler(async (req, res) => {
  const { title, description, category, subCategory, pricePerDay, securityDeposit, location, condition, lat, lng } =
    req.body;

  const images = (req.files || []).map((file) => ({ url: file.path, publicId: file.filename }));

  const item = await Item.create({
    owner: req.user._id,
    title,
    description,
    category,
    subCategory,
    pricePerDay,
    securityDeposit,
    location,
    condition,
    images,
    geoLocation: buildGeoLocation(lat, lng),
  });

  res.status(201).json(new ApiResponse(201, { item }, 'Item listed successfully'));
});

// GET /api/items  (public browse/search)
const getItems = asyncHandler(async (req, res) => {
  const { category, location, search, lat, lng, radiusKm } = req.query;

  const baseFilter = { status: 'active' };
  if (category) baseFilter.category = category;
  if (location) baseFilter.location = { $regex: location, $options: 'i' };

  // $near and $text can't be combined in one MongoDB query — a "near me"
  // search takes priority over free-text search when both are present, and
  // already returns nearest-first, so we skip the separate sort step for it.
  const isNearSearch = lat && lng;
  if (isNearSearch) {
    baseFilter.geoLocation = {
      $near: {
        $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        $maxDistance: (Number(radiusKm) || 25) * 1000,
      },
    };
  } else if (search) {
    baseFilter.$text = { $search: search };
  }

  const query = Item.find(baseFilter).populate(OWNER_POPULATE).populate(CATEGORY_POPULATE);
  const features = new ApiFeatures(query, req.query).filter();

  if (isNearSearch) {
    // MongoDB doesn't allow $near inside the aggregation that
    // countDocuments() runs under the hood, so an exact total isn't
    // available here without a separate $geoNear aggregation — not worth
    // the complexity for a "near me" quick-look list.
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 12, 50);
    const items = await features.query.skip((page - 1) * limit).limit(limit);
    return res.json(new ApiResponse(200, { items, pagination: { page, limit, total: null, totalPages: null } }));
  }

  features.sort();
  const pagination = await features.paginate();
  const items = await features.query;

  res.json(new ApiResponse(200, { items, pagination }));
});

// GET /api/items/mine  (owner's own listings, any status)
const getMyItems = asyncHandler(async (req, res) => {
  const items = await Item.find({ owner: req.user._id })
    .populate(CATEGORY_POPULATE)
    .sort('-createdAt');
  res.json(new ApiResponse(200, { items }));
});

// GET /api/items/:id
const getItemById = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate(OWNER_POPULATE).populate(CATEGORY_POPULATE);
  if (!item) throw new ApiError(404, 'Item not found');

  const isOwner = req.user && item.owner._id.equals(req.user._id);
  const isAdmin = req.user && req.user.role === 'admin';
  if (item.status !== 'active' && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Item not found');
  }

  res.json(new ApiResponse(200, { item }));
});

// GET /api/items/:id/availability — blocked date ranges for the booking calendar
const getItemAvailability = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).select('availability');
  if (!item) throw new ApiError(404, 'Item not found');

  const bookings = await Booking.find({ item: item._id, status: { $in: BLOCKING_STATUSES } }).select(
    'startDate endDate'
  );

  const blockedRanges = [
    ...item.availability.map((b) => ({ from: b.from, to: b.to })),
    ...bookings.map((b) => ({ from: b.startDate, to: b.endDate })),
  ];

  res.json(new ApiResponse(200, { blockedRanges }));
});

const assertCanModify = (item, user) => {
  if (!item) throw new ApiError(404, 'Item not found');
  if (!item.owner.equals(user._id) && user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to modify this item');
  }
};

// PATCH /api/items/:id
const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  assertCanModify(item, req.user);

  const editableFields = [
    'title',
    'description',
    'category',
    'subCategory',
    'pricePerDay',
    'securityDeposit',
    'location',
    'condition',
    'status',
    'availability',
  ];
  editableFields.forEach((field) => {
    if (req.body[field] !== undefined) item[field] = req.body[field];
  });

  if (req.body.lat !== undefined && req.body.lng !== undefined) {
    item.geoLocation = buildGeoLocation(req.body.lat, req.body.lng);
  }

  // Newly uploaded files are appended; existing images are left untouched
  // unless the caller removes them via DELETE /api/items/:id/images/:publicId.
  if (req.files?.length) {
    const newImages = req.files.map((file) => ({ url: file.path, publicId: file.filename }));
    item.images.push(...newImages);
  }

  await item.save();
  res.json(new ApiResponse(200, { item }, 'Item updated successfully'));
});

// DELETE /api/items/:id/images/:publicId
const removeItemImage = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  assertCanModify(item, req.user);

  const { publicId } = req.params;
  const exists = item.images.some((img) => img.publicId === publicId);
  if (!exists) throw new ApiError(404, 'Image not found on this item');

  await cloudinary.uploader.destroy(publicId).catch(() => null);
  item.images = item.images.filter((img) => img.publicId !== publicId);
  await item.save();

  res.json(new ApiResponse(200, { item }, 'Image removed'));
});

// DELETE /api/items/:id
const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  assertCanModify(item, req.user);

  await Promise.all(item.images.map((img) => cloudinary.uploader.destroy(img.publicId).catch(() => null)));
  await item.deleteOne();

  res.json(new ApiResponse(200, null, 'Item deleted successfully'));
});

module.exports = {
  createItem,
  getItems,
  getMyItems,
  getItemById,
  getItemAvailability,
  updateItem,
  removeItemImage,
  deleteItem,
};
