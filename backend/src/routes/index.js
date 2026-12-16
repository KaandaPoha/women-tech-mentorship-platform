const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const mentorRoutes = require('./mentor.routes');
const bookingRoutes = require('./booking.routes');
const availabilityRoutes = require('./availability.routes');
const reviewRoutes = require('./review.routes');
const resourceRoutes = require('./resource.routes');
const messageRoutes = require('./message.routes');
const walletRoutes = require('./wallet.routes');
const certificateRoutes = require('./certificate.routes');
const adminRoutes = require('./admin.routes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/mentors', mentorRoutes);
router.use('/bookings', bookingRoutes);
router.use('/availability', availabilityRoutes);
router.use('/reviews', reviewRoutes);
router.use('/resources', resourceRoutes);
router.use('/messages', messageRoutes);
router.use('/wallet', walletRoutes);
router.use('/certificates', certificateRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
