const { z } = require('zod');
const { STATUSES } = require('../config/constants');

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');
const status = z.enum(STATUSES, {
  errorMap: () => ({ message: `Status must be one of: ${STATUSES.join(', ')}` }),
});

// Treat "" (what an empty form/query field sends) as "not provided".
const emptyToUndefined = (value) => (value === '' ? undefined : value);

// Field rules shared by create and update.
const fields = {
  company: z.string().trim().min(1, 'Company is required').max(100),
  role: z.string().trim().min(1, 'Role is required').max(100),
  status,
  location: z.string().trim().max(100),
  // Only http(s): z.string().url() alone would also accept "javascript:..." links.
  jobUrl: z
    .string()
    .trim()
    .url('Must be a valid URL')
    .max(500)
    .refine((url) => /^https?:\/\//i.test(url), 'URL must start with http:// or https://')
    .or(z.literal('')),
  notes: z.string().trim().max(2000),
  appliedDate: z.coerce.date().nullable(),
  followUpDate: z.coerce.date().nullable(),
};

// On create: company + role are required, status defaults to "applied".
// Zod strips unknown keys, so a client can't sneak in { user: "someone else's id" }.
const createBody = z.object({
  company: fields.company,
  role: fields.role,
  status: fields.status.default('applied'),
  location: fields.location.optional(),
  jobUrl: fields.jobUrl.optional(),
  notes: fields.notes.optional(),
  appliedDate: fields.appliedDate.optional(),
  followUpDate: fields.followUpDate.optional(),
});

// On update: every field optional, but at least one must be sent.
const updateBody = z
  .object(fields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const listQuery = z.object({
  status: z.preprocess(emptyToUndefined, status.optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  overdue: z.preprocess(emptyToUndefined, z.enum(['true', 'false']).optional()),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(['newest', 'oldest', 'company', 'appliedDate']).default('newest')
  ),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  listApplications: z.object({ query: listQuery }),
  createApplication: z.object({ body: createBody }),
  updateApplication: z.object({ params: z.object({ id: objectId }), body: updateBody }),
  applicationId: z.object({ params: z.object({ id: objectId }) }),
};
