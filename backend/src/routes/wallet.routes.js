const express = require('express');
const router = express.Router();
const {
  getMyWallet,
  addMoney,
  withdraw,
  getMyTransactions,
} = require('../controllers/wallet.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/me', protect, getMyWallet);
router.post('/add-money', protect, addMoney);
router.post('/withdraw', protect, withdraw);
router.get('/transactions', protect, getMyTransactions);

module.exports = router;
