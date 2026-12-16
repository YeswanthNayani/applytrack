const { z } = require('zod');

const register = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50),
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    // bcrypt only uses the first 72 bytes, so we cap the length
    password: z.string().min(6, 'Password must be at least 6 characters').max(72),
  }),
});

const login = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required'),
  }),
});

module.exports = { register, login };
