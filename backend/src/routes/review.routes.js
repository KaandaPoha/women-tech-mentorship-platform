const express = require('express');
const router = express.Router();
const { createReview, getMentorReviews } = require('../controllers/review.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/', protect, createReview);
router.get('/mentor/:mentorId', getMentorReviews);

module.exports = router;
