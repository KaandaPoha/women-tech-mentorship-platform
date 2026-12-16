const Certificate = require('../models/Certificate');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const populateFields = [
  { path: 'learner', select: 'firstName lastName avatar email' },
  { path: 'mentor', select: 'firstName lastName avatar email' },
  { path: 'booking', select: 'topic date startTime endTime status' },
];

// @desc    Certificates earned by the logged-in learner
// @route   GET /api/certificates/me
// @access  Private (learner, admin)
const getMyCertificates = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'learner' ? { learner: req.user._id } : {};
  const certificates = await Certificate.find(filter)
    .populate(populateFields)
    .sort({ issuedAt: -1 });

  return ApiResponse.success(res, certificates, 'Certificates retrieved successfully');
});

// @desc    Certificates issued for the logged-in mentor's sessions
// @route   GET /api/certificates/mentor
// @access  Private (mentor, admin)
const getMentorCertificates = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'mentor' ? { mentor: req.user._id } : {};
  const certificates = await Certificate.find(filter)
    .populate(populateFields)
    .sort({ issuedAt: -1 });

  return ApiResponse.success(res, certificates, 'Certificates retrieved successfully');
});

// @desc    All certificates (admin)
// @route   GET /api/certificates/admin/all
// @access  Private/Admin
const getAllCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find()
    .populate(populateFields)
    .sort({ issuedAt: -1 })
    .limit(500);

  return ApiResponse.success(res, certificates, 'All certificates retrieved successfully');
});

// @desc    Certificate details
// @route   GET /api/certificates/:id
// @access  Private (participant or admin)
const getCertificateById = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id).populate(populateFields);

  if (!certificate) {
    return ApiResponse.error(res, 'Certificate not found', 404);
  }

  const isParticipant =
    certificate.learner._id.toString() === req.user._id.toString() ||
    certificate.mentor._id.toString() === req.user._id.toString();

  if (!isParticipant && req.user.role !== 'admin') {
    return ApiResponse.error(res, 'Not authorized to view this certificate', 403);
  }

  return ApiResponse.success(res, certificate, 'Certificate retrieved successfully');
});

// @desc    Public verification by certificate ID (no auth)
// @route   GET /api/certificates/verify/:certificateId
// @access  Public
const verifyCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findOne({
    certificateId: req.params.certificateId,
  })
    .populate('learner', 'firstName lastName')
    .populate('mentor', 'firstName lastName')
    .populate('booking', 'topic date');

  if (!certificate) {
    return ApiResponse.success(res, { valid: false }, 'Certificate not found');
  }

  return ApiResponse.success(
    res,
    {
      valid: true,
      certificateId: certificate.certificateId,
      learner: certificate.learner,
      mentor: certificate.mentor,
      sessionTopic: certificate.sessionTopic,
      sessionDate: certificate.sessionDate,
      hours: certificate.hours,
      issuedAt: certificate.issuedAt,
    },
    'Certificate is valid'
  );
});

module.exports = {
  getMyCertificates,
  getMentorCertificates,
  getAllCertificates,
  getCertificateById,
  verifyCertificate,
};
