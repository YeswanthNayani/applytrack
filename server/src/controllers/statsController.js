const Application = require('../models/Application');
const asyncHandler = require('../utils/asyncHandler');
const { STATUSES, ACTIVE_STATUSES } = require('../config/constants');

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

// GET /api/stats  - numbers for the dashboard cards
const getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id; // already an ObjectId: aggregate() does NOT auto-cast strings like find() does

  const [grouped, overdueFollowUps, appliedLast30Days] = await Promise.all([
    // MongoDB aggregation: filter to this user's docs, then count them per status
    Application.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.countDocuments({ user: userId, ...Application.overdueCondition() }),
    Application.countDocuments({
      user: userId,
      appliedDate: { $gte: new Date(Date.now() - THIRTY_DAYS_MS) },
    }),
  ]);

  // $group only returns statuses that exist, so start from zeros to give the frontend a stable shape
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  grouped.forEach(({ _id, count }) => {
    byStatus[_id] = count;
  });

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const active = ACTIVE_STATUSES.reduce((sum, s) => sum + byStatus[s], 0);

  res.json({
    success: true,
    data: { total, active, byStatus, overdueFollowUps, appliedLast30Days },
  });
});

module.exports = { getStats };
