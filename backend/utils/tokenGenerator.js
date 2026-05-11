const crypto = require('crypto');

/**
 * Generate a cryptographically secure invite token
 * @param {number} length - Token length in bytes (default 32)
 * @returns {string} Hex-encoded token
 */
function generateToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Generate a batch of invite tokens
 * @param {number} count - Number of tokens to generate
 * @param {number} length - Token length in bytes
 * @returns {string[]} Array of hex-encoded tokens
 */
function generateTokenBatch(count = 1, length = 32) {
  const tokens = [];
  for (let i = 0; i < count; i++) {
    tokens.push(generateToken(length));
  }
  return tokens;
}

module.exports = { generateToken, generateTokenBatch };
