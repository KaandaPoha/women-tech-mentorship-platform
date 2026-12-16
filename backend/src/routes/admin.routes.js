const express = require('express');
const router = express.Router();
const { getOverview, getAllBookings, getAllWallets } = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.use(protect, authorize('admin'));

router.get('/overview', getOverview);
router.get('/bookings', getAllBookings);
router.get('/wallets', getAllWallets);

module.exports = router;
