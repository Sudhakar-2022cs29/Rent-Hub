const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, attachUserIfPresent } = require('../middleware/authMiddleware');
const { uploadItemImages } = require('../config/multer');
const {
  createItem,
  getItems,
  getMyItems,
  getItemById,
  getItemAvailability,
  updateItem,
  removeItemImage,
  deleteItem,
} = require('../controllers/itemController');

const router = express.Router();

const itemValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').isMongoId().withMessage('A valid category is required'),
  body('pricePerDay').isFloat({ min: 0 }).withMessage('Price per day must be a positive number'),
  body('location').trim().notEmpty().withMessage('Location is required'),
];

router.get('/', getItems);
router.get('/mine', protect, getMyItems);
router.get('/:id', attachUserIfPresent, getItemById);
router.get('/:id/availability', getItemAvailability);

router.post('/', protect, uploadItemImages, itemValidation, validate, createItem);
router.patch('/:id', protect, uploadItemImages, updateItem);
router.delete('/:id/images/:publicId', protect, removeItemImage);
router.delete('/:id', protect, deleteItem);

module.exports = router;
