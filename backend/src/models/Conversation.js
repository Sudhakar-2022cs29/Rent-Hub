const mongoose = require('mongoose');

// A conversation is between exactly two users, optionally scoped to an item
// (e.g. a renter messaging an owner about a listing). `lastMessage`/
// `lastMessageAt` are denormalized so the conversation list can be rendered
// without a join against Message on every load.
const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      validate: (v) => v.length === 2,
    },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });

module.exports = mongoose.model('Conversation', conversationSchema);
