const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validated.body;

  if (await User.exists({ email })) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password });
  res.status(201).json({ success: true, data: { user, token: signToken(user._id) } });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;

  // password is `select: false` in the schema, so we ask for it explicitly here
  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = user && (await user.comparePassword(password));

  // Same message for "no such email" and "wrong password" so attackers can't discover which emails exist
  if (!passwordMatches) throw new ApiError(401, 'Invalid email or password');

  res.json({ success: true, data: { user, token: signToken(user._id) } });
});

// GET /api/auth/me  (protected) - lets the frontend restore a session from a stored token
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

module.exports = { register, login, me };
