// Escapes regex special characters so user search text is matched literally.
// Without this, searching for "c++" or "(" would crash the query or be abused (ReDoS).
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = escapeRegex;
