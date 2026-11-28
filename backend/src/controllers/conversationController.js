const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { sendMessage: sendMessageService } = require('../services/chatService');

const PARTICIPANT_POPULATE = { path: 'participants', select: 'name avatar' };
const ITEM_POPULATE = { path: 'item', select: 'title images' };

// POST /api/conversations — finds an existing conversation between the two
// users (for this item) or creates one.
const startConversation = asyncHandler(async (req, res) => {
  const { recipientId, itemId } = req.body;

  if (recipientId === String(req.user._id)) {
    throw new ApiError(400, 'You cannot start a conversation with yourself');
  }

  const filter = {
    participants: { $all: [req.user._id, recipientId], $size: 2 },
    ...(itemId ? { item: itemId } : { item: { $exists: false } }),
  };

  let conversation = await Conversation.findOne(filter);
  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user._id, recipientId],
      item: itemId || undefined,
    });
  }

  await conversation.populate([PARTICIPANT_POPULATE, ITEM_POPULATE]);
  res.status(201).json(new ApiResponse(201, { conversation }));
});

// GET /api/conversations
const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate(PARTICIPANT_POPULATE)
    .populate(ITEM_POPULATE)
    .sort('-lastMessageAt');

  // Unread count per conversation: messages not sent by me with no readAt.
  const unreadCounts = await Message.aggregate([
    {
      $match: {
        conversation: { $in: conversations.map((c) => c._id) },
        sender: { $ne: req.user._id },
        readAt: null,
      },
    },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);
  const unreadMap = new Map(unreadCounts.map((u) => [u._id.toString(), u.count]));

  const withUnread = conversations.map((c) => ({
    ...c.toObject(),
    unreadCount: unreadMap.get(c._id.toString()) || 0,
  }));

  res.json(new ApiResponse(200, { conversations: withUnread }));
});

const assertParticipant = async (conversationId, userId) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw new ApiError(404, 'Conversation not found');
  if (!conversation.participants.some((p) => p.equals(userId))) {
    throw new ApiError(403, 'You are not part of this conversation');
  }
  return conversation;
};

// GET /api/conversations/:id/messages
const getMessages = asyncHandler(async (req, res) => {
  await assertParticipant(req.params.id, req.user._id);

  const messages = await Message.find({ conversation: req.params.id })
    .populate('sender', 'name avatar')
    .sort('createdAt');

  res.json(new ApiResponse(200, { messages }));
});

// POST /api/conversations/:id/messages — REST fallback; the socket handler
// calls the same service so both paths behave identically.
const postMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  const io = req.app.get('io');

  const message = await sendMessageService({ conversationId: req.params.id, senderId: req.user._id, text, io });
  res.status(201).json(new ApiResponse(201, { message }));
});

// PATCH /api/conversations/:id/read
const markAsRead = asyncHandler(async (req, res) => {
  await assertParticipant(req.params.id, req.user._id);

  await Message.updateMany(
    { conversation: req.params.id, sender: { $ne: req.user._id }, readAt: null },
    { $set: { readAt: new Date() } }
  );

  res.json(new ApiResponse(200, null, 'Marked as read'));
});

module.exports = { startConversation, getConversations, getMessages, postMessage, markAsRead };
