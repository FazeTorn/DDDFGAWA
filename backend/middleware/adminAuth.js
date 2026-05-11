const bcrypt = require('bcrypt');
const crypto = require('crypto');

/**
 * Verify admin token from request header
 * Tokens are signed with ADMIN_SECRET
 */
function adminAuth(req, res, next) {
  const token = req.headers['x-admin-token'];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Dark says: No admin token provided.'
    });
  }

  try {
    // Token format: base64(username:timestamp):signature
    const [payload, signature] = token.split('.');
    
    if (!payload || !signature) {
      throw new Error('Invalid token format');
    }

    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', process.env.ADMIN_SECRET)
      .update(payload)
      .digest('hex');

    if (signature !== expectedSignature) {
      throw new Error('Invalid signature');
    }

    // Decode payload
    const decoded = Buffer.from(payload, 'base64').toString('utf-8');
    const [username, timestamp] = decoded.split(':');

    // Check token age (24 hours)
    const tokenAge = Date.now() - parseInt(timestamp);
    const maxAge = 24 * 60 * 60 * 1000;

    if (tokenAge > maxAge) {
      return res.status(401).json({
        success: false,
        message: 'Dark says: Your session has expired. Please log in again.'
      });
    }

    if (username !== process.env.ADMIN_USERNAME) {
      throw new Error('Invalid username in token');
    }

    req.adminUser = username;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Dark says: Invalid admin credentials.'
    });
  }
}

/**
 * Generate an admin token
 */
function generateAdminToken(username) {
  const payload = Buffer.from(`${username}:${Date.now()}`).toString('base64');
  const signature = crypto
    .createHmac('sha256', process.env.ADMIN_SECRET)
    .update(payload)
    .digest('hex');
  return `${payload}.${signature}`;
}

module.exports = { adminAuth, generateAdminToken };
