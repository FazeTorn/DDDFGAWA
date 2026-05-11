const admin = require('firebase-admin');

/**
 * Site guard middleware - blocks public routes when site is closed.
 * Admin routes are exempt.
 */
async function siteGuard(req, res, next) {
  try {
    const db = req.app.get('db');
    const settingsDoc = await db.collection('settings').doc('global').get();

    if (settingsDoc.exists) {
      const settings = settingsDoc.data();

      if (settings.siteOpen === false) {
        return res.status(503).json({
          success: false,
          siteOpen: false,
          message: settings.closureMessage || 'Dark has closed the gates. No giveaways at this time.'
        });
      }
    }

    next();
  } catch (err) {
    console.error('Site guard error:', err);
    next();
  }
}

module.exports = siteGuard;
