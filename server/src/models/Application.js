const mongoose = require('mongoose');
const { STATUSES, ACTIVE_STATUSES } = require('../config/constants');

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: 100,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: 100,
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: '{VALUE} is not a valid status' },
      default: 'applied',
    },
    location: { type: String, trim: true, maxlength: 100 },
    jobUrl: { type: String, trim: true, maxlength: 500 },
    notes: { type: String, trim: true, maxlength: 2000 },
    appliedDate: { type: Date },
    followUpDate: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
  }
);

// Compound indexes match our most common queries: "my applications, filtered by status / newest first".
applicationSchema.index({ user: 1, status: 1 });
applicationSchema.index({ user: 1, createdAt: -1 });

// Computed at read time, never stored, so it can't go stale.
applicationSchema.virtual('isOverdue').get(function () {
  return (
    Boolean(this.followUpDate) &&
    this.followUpDate < new Date() &&
    ACTIVE_STATUSES.includes(this.status)
  );
});

// One definition of "overdue", reused by the list filter and the stats endpoint.
applicationSchema.statics.overdueCondition = function () {
  return { followUpDate: { $lt: new Date() }, status: { $in: ACTIVE_STATUSES } };
};

module.exports = mongoose.model('Application', applicationSchema);
