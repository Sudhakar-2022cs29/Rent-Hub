const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const { sendMessage } = require('../services/chatService');

// Authenticates the socket using the same access token the REST API uses,
// passed via `socket.handshake.auth.token` (not a cookie/header, since
// browsers don't attach those to the WebSocket upgrade automatically).
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Not authorized'));

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) return next(new Error('Not authorized'));

    socket.userId = user._id.toString();
    next();
  } catch (error) {
    next(new Error('Not authorized'));
  }
};

const setupMessageSocket = (io) => {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    // Joining a conversation-specific room scopes 'newMessage' broadcasts to
    // just its two participants (verified below) instead of every socket.
    socket.on('joinConversation', async (conversationId) => {
      const conversation = await Conversation.findById(conversationId);
      if (conversation?.participants.some((p) => p.toString() === socket.userId)) {
        socket.join(`conversation:${conversationId}`);
      }
    });

    socket.on('leaveConversation', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('sendMessage', async ({ conversationId, text }, callback) => {
      try {
        const message = await sendMessage({ conversationId, senderId: socket.userId, text, io });
        callback?.({ success: true, message });
      } catch (error) {
        callback?.({ success: false, message: error.message });
      }
    });

    socket.on('typing', ({ conversationId, isTyping }) => {
      socket.to(`conversation:${conversationId}`).emit('userTyping', { userId: socket.userId, isTyping });
    });
  });
};

module.exports = setupMessageSocket;
