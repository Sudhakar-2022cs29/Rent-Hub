const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getUsers,
  updateUser,
  getItemsForModeration,
  approveItem,
  rejectItem,
  getAllBookings,
  getAnalytics,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/users', getUsers);
router.patch('/users/:id', updateUser);

router.get('/items', getItemsForModeration);
router.patch('/items/:id/approve', approveItem);
router.patch('/items/:id/reject', rejectItem);

router.get('/bookings', getAllBookings);

router.get('/analytics', getAnalytics);

module.exports = router;
