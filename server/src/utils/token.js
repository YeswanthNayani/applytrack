const jwt = require('jsonwebtoken');
const env = require('../config/env');

// The token only carries the user id. Everything else is looked up from the DB
// on each request, so a deleted user's token stops working immediately.
const signToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

module.exports = { signToken };
