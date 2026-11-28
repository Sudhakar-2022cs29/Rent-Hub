const ApiError = require('../utils/ApiError');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

// Shared by the REST send-message endpoint and the Socket.IO handler so both
// paths validate, persist, and broadcast identically.
const sendMessage = async ({ conversationId, senderId, text, io }) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw new ApiError(404, 'Conversation not found');
  if (!conversation.participants.some((p) => p.equals(senderId))) {
    throw new ApiError(403, 'You are not part of this conversation');
  }

  const message = await Message.create({ conversation: conversationId, sender: senderId, text });
  await message.populate('sender', 'name avatar');

  conversation.lastMessage = text;
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  if (io) {
    io.to(`conversation:${conversationId}`).emit('newMessage', message);
    // Also notify each participant's personal room so an unopened
    // conversation's list entry / unread badge can update live.
    conversation.participants.forEach((participantId) => {
      io.to(`user:${participantId}`).emit('conversationUpdated', {
        conversationId: conversation._id,
        lastMessage: conversation.lastMessage,
        lastMessageAt: conversation.lastMessageAt,
      });
    });
  }

  return message;
};

module.exports = { sendMessage };
