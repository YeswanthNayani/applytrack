// The pipeline stages of a job application, in order.
const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

// Stages where a follow-up still makes sense (an offer or rejection is "done").
const ACTIVE_STATUSES = ['wishlist', 'applied', 'interview'];

module.exports = { STATUSES, ACTIVE_STATUSES };
