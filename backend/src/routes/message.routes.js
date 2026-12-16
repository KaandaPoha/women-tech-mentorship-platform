const express = require('express');
const router = express.Router();
const {
  getConversations,
  startConversation,
  getMessages,
  sendMessage,
  markConversationRead,
  getUnreadCount,
} = require('../controllers/message.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/conversations', protect, getConversations);
router.post('/conversations', protect, startConversation);
router.get('/conversations/:id', protect, getMessages);
router.post('/conversations/:id', protect, sendMessage);
router.patch('/conversations/:id/read', protect, markConversationRead);
router.get('/unread-count', protect, getUnreadCount);

module.exports = router;
