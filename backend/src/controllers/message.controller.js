const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const Booking = require('../models/Booking');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const userFields = 'firstName lastName avatar role';

const isParticipant = (conversation, userId) => {
  const idOf = (value) => (value && value._id ? value._id.toString() : value.toString());
  return (
    idOf(conversation.learner) === userId.toString() ||
    idOf(conversation.mentor) === userId.toString()
  );
};

// @desc    List conversations for the logged-in learner/mentor (all conversations for admin)
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ learner: req.user._id }, { mentor: req.user._id }] };

  const conversations = await Conversation.find(filter)
    .populate('learner', userFields)
    .populate('mentor', userFields)
    .sort({ lastMessageAt: -1 })
    .limit(100);

  const ids = conversations.map((c) => c._id);
  const unreadCounts = await Message.aggregate([
    {
      $match: {
        conversation: { $in: ids },
        sender: { $ne: req.user._id },
        readAt: null,
      },
    },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);
  const unreadMap = unreadCounts.reduce((acc, item) => {
    acc[item._id.toString()] = item.count;
    return acc;
  }, {});

  const data = conversations.map((conversation) => {
    const otherUser =
      req.user.role === 'mentor'
        ? conversation.learner
        : req.user.role === 'learner'
          ? conversation.mentor
          : null;

    return {
      id: conversation._id,
      learner: conversation.learner,
      mentor: conversation.mentor,
      otherUser,
      lastMessageText: conversation.lastMessageText,
      lastMessageAt: conversation.lastMessageAt,
      unreadCount: unreadMap[conversation._id.toString()] || 0,
    };
  });

  return ApiResponse.success(res, data, 'Conversations retrieved successfully');
});

// @desc    Start (or reuse) a conversation
// @route   POST /api/messages/conversations
// @access  Private (learner or mentor)
const startConversation = asyncHandler(async (req, res) => {
  const { mentorId, learnerId } = req.body;

  let learner;
  let mentor;

  if (req.user.role === 'learner') {
    if (!mentorId) {
      return ApiResponse.error(res, 'mentorId is required', 400);
    }
    learner = req.user;
    mentor = await User.findById(mentorId);
  } else if (req.user.role === 'mentor') {
    if (!learnerId) {
      return ApiResponse.error(res, 'learnerId is required', 400);
    }
    const hasBooking = await Booking.exists({ learner: learnerId, mentor: req.user._id });
    if (!hasBooking) {
      return ApiResponse.error(
        res,
        'You can only message learners who have booked a session with you',
        403
      );
    }
    learner = await User.findById(learnerId);
    mentor = req.user;
  } else {
    return ApiResponse.error(
      res,
      'Admins can view conversations but cannot start or send messages',
      403
    );
  }

  if (!learner || learner.role !== 'learner') {
    return ApiResponse.error(res, 'Learner not found', 404);
  }
  if (!mentor || mentor.role !== 'mentor' || !mentor.isActive) {
    return ApiResponse.error(res, 'Mentor not found or inactive', 404);
  }

  let conversation = await Conversation.findOne({ learner: learner._id, mentor: mentor._id });
  if (!conversation) {
    conversation = await Conversation.create({ learner: learner._id, mentor: mentor._id });
  }

  const populated = await Conversation.findById(conversation._id)
    .populate('learner', userFields)
    .populate('mentor', userFields);

  return ApiResponse.success(
    res,
    {
      id: populated._id,
      conversation: populated,
      learner: populated.learner,
      mentor: populated.mentor,
    },
    'Conversation ready'
  );
});

// @desc    Get messages in a conversation (marks the other side's messages as read)
// @route   GET /api/messages/conversations/:id
// @access  Private (participant or admin)
const getMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
    .populate('learner', userFields)
    .populate('mentor', userFields);

  if (!conversation) {
    return ApiResponse.error(res, 'Conversation not found', 404);
  }

  const participant = isParticipant(conversation, req.user._id);
  if (!participant && req.user.role !== 'admin') {
    return ApiResponse.error(res, 'Not authorized to view this conversation', 403);
  }

  const messages = await Message.find({ conversation: conversation._id })
    .populate('sender', userFields)
    .sort({ createdAt: 1 })
    .limit(200);

  if (participant) {
    await Message.updateMany(
      { conversation: conversation._id, sender: { $ne: req.user._id }, readAt: null },
      { $set: { readAt: new Date() } }
    );
  }

  return ApiResponse.success(
    res,
    {
      id: conversation._id,
      learner: conversation.learner,
      mentor: conversation.mentor,
      messages,
      readOnly: !participant,
    },
    'Messages retrieved successfully'
  );
});

// @desc    Send a text message
// @route   POST /api/messages/conversations/:id
// @access  Private (participant)
const sendMessage = asyncHandler(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) {
    return ApiResponse.error(res, 'Message text is required', 400);
  }
  if (text.length > 2000) {
    return ApiResponse.error(res, 'Message cannot exceed 2000 characters', 400);
  }

  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    return ApiResponse.error(res, 'Conversation not found', 404);
  }
  if (!isParticipant(conversation, req.user._id)) {
    return ApiResponse.error(res, 'Not authorized to send messages here', 403);
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    text,
  });

  conversation.lastMessageText = text.slice(0, 200);
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  const populated = await Message.findById(message._id).populate('sender', userFields);

  return ApiResponse.created(res, populated, 'Message sent successfully');
});

// @desc    Mark all incoming messages in a conversation as read
// @route   PATCH /api/messages/conversations/:id/read
// @access  Private (participant)
const markConversationRead = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    return ApiResponse.error(res, 'Conversation not found', 404);
  }
  if (!isParticipant(conversation, req.user._id)) {
    return ApiResponse.error(res, 'Not authorized to update this conversation', 403);
  }

  const result = await Message.updateMany(
    { conversation: conversation._id, sender: { $ne: req.user._id }, readAt: null },
    { $set: { readAt: new Date() } }
  );

  return ApiResponse.success(res, { updated: result.modifiedCount }, 'Conversation marked as read');
});

// @desc    Total unread messages for the logged-in user
// @route   GET /api/messages/unread-count
// @access  Private
const getUnreadCount = asyncHandler(async (req, res) => {
  const conversationIds = await Conversation.find({
    $or: [{ learner: req.user._id }, { mentor: req.user._id }],
  }).distinct('_id');

  const count = await Message.countDocuments({
    conversation: { $in: conversationIds },
    sender: { $ne: req.user._id },
    readAt: null,
  });

  return ApiResponse.success(res, { count }, 'Unread count retrieved');
});

module.exports = {
  getConversations,
  startConversation,
  getMessages,
  sendMessage,
  markConversationRead,
  getUnreadCount,
};
