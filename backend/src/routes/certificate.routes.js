const express = require('express');
const router = express.Router();
const {
  getMyCertificates,
  getMentorCertificates,
  getAllCertificates,
  getCertificateById,
  verifyCertificate,
} = require('../controllers/certificate.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

// Public verification (must be registered before /:id)
router.get('/verify/:certificateId', verifyCertificate);

router.get('/me', protect, authorize('learner', 'admin'), getMyCertificates);
router.get('/mentor', protect, authorize('mentor', 'admin'), getMentorCertificates);
router.get('/admin/all', protect, authorize('admin'), getAllCertificates);
router.get('/:id', protect, getCertificateById);

module.exports = router;
