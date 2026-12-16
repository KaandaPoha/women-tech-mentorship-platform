const express = require('express');
const router = express.Router();
const {
  getMentorAvailability,
  setAvailability,
  deleteAvailabilitySlot,
} = require('../controllers/availability.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/:mentorId', getMentorAvailability);
router.post('/', protect, authorize('mentor', 'admin'), setAvailability);
router.delete('/:id', protect, authorize('mentor', 'admin'), deleteAvailabilitySlot);

module.exports = router;
