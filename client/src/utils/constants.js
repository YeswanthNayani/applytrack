// Must match the STATUSES array on the server (server/src/config/constants.js).
export const STATUSES = [
  { key: 'wishlist', label: 'Wishlist' },
  { key: 'applied', label: 'Applied' },
  { key: 'interview', label: 'Interview' },
  { key: 'offer', label: 'Offer' },
  { key: 'rejected', label: 'Rejected' },
];

export const STATUS_LABELS = Object.fromEntries(STATUSES.map((s) => [s.key, s.label]));
