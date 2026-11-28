const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getFavorites, getFavoriteIds, toggleFavorite } = require('../controllers/userController');

const router = express.Router();

router.use(protect);

router.get('/favorites', getFavorites);
router.get('/favorites/ids', getFavoriteIds);
router.post('/favorites/:itemId', toggleFavorite);

module.exports = router;
