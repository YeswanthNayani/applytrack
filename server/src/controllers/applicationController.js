const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  company: { company: 1 },
  appliedDate: { appliedDate: -1 },
};

// GET /api/applications?status=&search=&overdue=&sort=&page=&limit=
const listApplications = asyncHandler(async (req, res) => {
  const { status, search, overdue, sort, page, limit } = req.validated.query;

  // Every query is scoped to the logged-in user. This is what keeps users' data private.
  const conditions = [{ user: req.user._id }];
  if (status) conditions.push({ status });
  if (overdue === 'true') conditions.push(Application.overdueCondition());
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    conditions.push({ $or: [{ company: pattern }, { role: pattern }] });
  }
  const filter = { $and: conditions };

  const [data, total] = await Promise.all([
    Application.find(filter)
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// GET /api/applications/:id
const getApplication = asyncHandler(async (req, res) => {
  // Filtering by user too means someone else's id looks exactly like a missing one (404, not 403),
  // so we never confirm that another user's record exists.
  const application = await Application.findOne({
    _id: req.validated.params.id,
    user: req.user._id,
  });
  if (!application) throw new ApiError(404, 'Application not found');

  res.json({ success: true, data: application });
});

// POST /api/applications
const createApplication = asyncHandler(async (req, res) => {
  const body = req.validated.body;

  const application = await Application.create({
    ...body,
    // A wishlist job hasn't been applied to yet, so only default the date for real applications
    appliedDate: body.appliedDate ?? (body.status === 'wishlist' ? undefined : new Date()),
    user: req.user._id, // always taken from the token, never from the request body
  });

  res.status(201).json({ success: true, data: application });
});

// PATCH /api/applications/:id  (partial update; the Kanban board uses it to change only `status`)
const updateApplication = asyncHandler(async (req, res) => {
  const { params, body } = req.validated;

  const application = await Application.findOneAndUpdate(
    { _id: params.id, user: req.user._id },
    { $set: body },
    { new: true, runValidators: true }
  );
  if (!application) throw new ApiError(404, 'Application not found');

  res.json({ success: true, data: application });
});

// DELETE /api/applications/:id
const deleteApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndDelete({
    _id: req.validated.params.id,
    user: req.user._id,
  });
  if (!application) throw new ApiError(404, 'Application not found');

  res.status(204).send();
});

module.exports = {
  listApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
};
