const express = require('express');
const router = express.Router();
const {
  getAllResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  toggleLikeResource,
} = require('../controllers/resource.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.get('/', getAllResources);
router.get('/:id', getResourceById);
router.post('/', protect, authorize('mentor', 'admin'), createResource);
router.put('/:id', protect, updateResource);
router.delete('/:id', protect, deleteResource);
router.post('/:id/like', protect, toggleLikeResource);

module.exports = router;
