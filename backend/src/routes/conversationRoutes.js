const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/authMiddleware');
const {
  startConversation,
  getConversations,
  getMessages,
  postMessage,
  markAsRead,
} = require('../controllers/conversationController');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [body('recipientId').isMongoId().withMessage('A valid recipient is required')],
  validate,
  startConversation
);

router.get('/', getConversations);
router.get('/:id/messages', getMessages);
router.post('/:id/messages', [body('text').trim().notEmpty().withMessage('Message cannot be empty')], validate, postMessage);
router.patch('/:id/read', markAsRead);

module.exports = router;
