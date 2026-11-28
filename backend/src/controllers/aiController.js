const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const aiService = require('../services/aiService');

const generateListingDescription = asyncHandler(async (req, res) => {
  const { name, category, condition, specs, pricePerDay, location } = req.body;

  const draft = await aiService.generateListingDraft({ name, category, condition, specs, pricePerDay, location });

  res.json(new ApiResponse(200, { draft }, 'Listing draft generated'));
});

const chatWithAssistant = asyncHandler(async (req, res) => {
  const { reply, items } = await aiService.runAssistant(req.body.messages);

  res.json(new ApiResponse(200, { reply, items }, 'Assistant reply generated'));
});

module.exports = { generateListingDescription, chatWithAssistant };
