const Resource = require('../models/Resource');
const ApiResponse = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get resources with filtering and search
// @route   GET /api/resources
// @access  Public
const getAllResources = asyncHandler(async (req, res) => {
  const { category, difficulty, type, search, page = 1, limit = 12 } = req.query;
  const filter = {};

  if (category) filter.category = category;
  if (difficulty) filter.difficulty = difficulty;
  if (type) filter.type = type;

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [resources, total] = await Promise.all([
    Resource.find(filter)
      .populate('addedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Resource.countDocuments(filter),
  ]);

  return ApiResponse.paginated(
    res,
    resources,
    page,
    limit,
    total,
    'Resources retrieved successfully'
  );
});

// @desc    Get resource details by ID
// @route   GET /api/resources/:id
// @access  Public
const getResourceById = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id).populate(
    'addedBy',
    'firstName lastName'
  );

  if (!resource) {
    return ApiResponse.error(res, 'Resource not found', 404);
  }

  return ApiResponse.success(res, resource, 'Resource retrieved');
});

// @desc    Create a learning resource
// @route   POST /api/resources
// @access  Private (Admin or Mentor)
const createResource = asyncHandler(async (req, res) => {
  const { title, description, type, url, category, difficulty, tags, thumbnail } = req.body;

  const resource = await Resource.create({
    title,
    description,
    type,
    url,
    category,
    difficulty: difficulty || 'beginner',
    tags: Array.isArray(tags) ? tags : [],
    thumbnail: thumbnail || '',
    addedBy: req.user._id,
  });

  return ApiResponse.created(res, resource, 'Resource created successfully');
});

// @desc    Update a learning resource
// @route   PUT /api/resources/:id
// @access  Private (Admin or Owner)
const updateResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    return ApiResponse.error(res, 'Resource not found', 404);
  }

  const isOwner = resource.addedBy && resource.addedBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return ApiResponse.error(res, 'Not authorized to modify this resource', 403);
  }

  const updated = await Resource.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  return ApiResponse.success(res, updated, 'Resource updated successfully');
});

// @desc    Delete a learning resource
// @route   DELETE /api/resources/:id
// @access  Private (Admin or Owner)
const deleteResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    return ApiResponse.error(res, 'Resource not found', 404);
  }

  const isOwner = resource.addedBy && resource.addedBy.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return ApiResponse.error(res, 'Not authorized to delete this resource', 403);
  }

  await resource.deleteOne();
  return ApiResponse.success(res, null, 'Resource deleted successfully');
});

// @desc    Like / bookmark a resource
// @route   POST /api/resources/:id/like
// @access  Private
const toggleLikeResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    return ApiResponse.error(res, 'Resource not found', 404);
  }

  const alreadyLiked = resource.likes && resource.likes.includes(req.user._id);
  if (alreadyLiked) {
    resource.likes.pull(req.user._id);
  } else {
    if (!resource.likes) resource.likes = [];
    resource.likes.push(req.user._id);
  }

  await resource.save();
  return ApiResponse.success(
    res,
    { likesCount: resource.likes.length, isLiked: !alreadyLiked },
    'Resource like toggled'
  );
});

module.exports = {
  getAllResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  toggleLikeResource,
};
