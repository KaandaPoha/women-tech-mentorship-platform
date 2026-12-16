const express = require('express');
const router = express.Router();
const {
  getAllMentors,
  applyAsMentor,
  getMentorById,
  getMyMentorProfile,
  createOrUpdateProfile,
  getFeaturedMentors,
  getMentorStats,
  getRecommendedMentors,
  getMLCorpus,
  getAdminMentors,
  adminCreateMentor,
  adminUpdateMentor,
  approveMentor,
  rejectMentor,
  toggleMentorStatus,
  deleteMentor,
} = require('../controllers/mentor.controller');
const {
  mentorProfileValidator,
  mentorApplicationValidator,
  adminCreateMentorValidator,
  adminUpdateMentorValidator,
} = require('../validators/mentor.validator');
const { validate } = require('../middleware/validate.middleware');
const { protect, optionalProtect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

// Public discovery & external mentor application
router.get('/', getAllMentors);
router.get('/featured', getFeaturedMentors);
router.get('/ml-corpus', getMLCorpus);
router.post('/apply', mentorApplicationValidator, validate, applyAsMentor);

// Learner / Admin recommendations
router.get('/recommendations', protect, authorize('learner', 'admin'), getRecommendedMentors);

// Mentor self-service endpoints
router.get('/profile/me', protect, authorize('mentor', 'admin'), getMyMentorProfile);
router.get('/stats/me', protect, authorize('mentor', 'admin'), getMentorStats);
router.post('/profile', protect, authorize('mentor', 'admin'), mentorProfileValidator, validate, createOrUpdateProfile);

// Admin mentor management endpoints (registered before /:id)
router.get('/admin/all', protect, authorize('admin'), getAdminMentors);
router.post('/admin', protect, authorize('admin'), adminCreateMentorValidator, validate, adminCreateMentor);
router.put('/admin/:id', protect, authorize('admin'), adminUpdateMentorValidator, validate, adminUpdateMentor);
router.patch('/admin/:id/approve', protect, authorize('admin'), approveMentor);
router.patch('/admin/:id/reject', protect, authorize('admin'), rejectMentor);
router.patch('/admin/:id/toggle-status', protect, authorize('admin'), toggleMentorStatus);
router.delete('/admin/:id', protect, authorize('admin'), deleteMentor);

// Mentor public details (must be last)
router.get('/:id', optionalProtect, getMentorById);

module.exports = router;
