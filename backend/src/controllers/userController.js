const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const User = require('../models/User');

// GET /api/users/favorites
const getFavorites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'favorites',
    populate: [
      { path: 'owner', select: 'name avatar' },
      { path: 'category', select: 'name slug icon' },
    ],
  });

  res.json(new ApiResponse(200, { items: user.favorites }));
});

// GET /api/users/favorites/ids — lightweight id list, used to hydrate heart
// icons across a browse grid without fetching full item objects.
const getFavoriteIds = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('favorites');
  res.json(new ApiResponse(200, { favoriteIds: user.favorites }));
});

// POST /api/users/favorites/:itemId — toggles on/off
const toggleFavorite = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const user = await User.findById(req.user._id);

  const index = user.favorites.findIndex((id) => id.equals(itemId));
  let favorited;
  if (index === -1) {
    user.favorites.push(itemId);
    favorited = true;
  } else {
    user.favorites.splice(index, 1);
    favorited = false;
  }

  await user.save();
  res.json(new ApiResponse(200, { favorited, favoriteIds: user.favorites }, favorited ? 'Added to favorites' : 'Removed from favorites'));
});

module.exports = { getFavorites, getFavoriteIds, toggleFavorite };
