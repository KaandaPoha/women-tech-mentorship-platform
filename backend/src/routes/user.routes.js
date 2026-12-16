const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  toggleUserStatus,
} = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/profile', protect, getUserProfile);
router.get('/profile/:id', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);

// Admin user management
router.get('/', protect, authorize('admin'), getAllUsers);
router.patch('/:id/toggle-status', protect, authorize('admin'), toggleUserStatus);

module.exports = router;
