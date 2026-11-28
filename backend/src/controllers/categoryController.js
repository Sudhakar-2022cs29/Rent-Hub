const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const Category = require('../models/Category');

const slugify = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// GET /api/categories
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort('name');
  res.json(new ApiResponse(200, { categories }));
});

// POST /api/categories  (admin only)
const createCategory = asyncHandler(async (req, res) => {
  const { name, icon } = req.body;
  const slug = slugify(name);

  const existing = await Category.findOne({ slug });
  if (existing) throw new ApiError(409, 'A category with this name already exists');

  const category = await Category.create({ name, slug, icon });
  res.status(201).json(new ApiResponse(201, { category }, 'Category created'));
});

// PATCH /api/categories/:id  (admin only)
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  if (req.body.name) {
    category.name = req.body.name;
    category.slug = slugify(req.body.name);
  }
  if (req.body.icon !== undefined) category.icon = req.body.icon;

  await category.save();
  res.json(new ApiResponse(200, { category }, 'Category updated'));
});

// DELETE /api/categories/:id  (admin only)
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  await category.deleteOne();
  res.json(new ApiResponse(200, null, 'Category deleted'));
});

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
