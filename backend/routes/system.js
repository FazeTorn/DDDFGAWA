const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/adminAuth');

// POST /api/system/toggle - toggle site open/closed (admin)
router.post('/toggle', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { siteOpen, closureMessage } = req.body;

    await db.collection('settings').doc('global').set({
      siteOpen: siteOpen !== false,
      closureMessage: closureMessage || 'Dark has closed the gates. No giveaways at this time.',
      updatedAt: new Date().toISOString()
    }, { merge: true });

    // Admin audit log
    await db.collection('auditLogs').add({
      type: siteOpen ? 'SITE_OPENED' : 'SITE_CLOSED',
      visibility: 'admin',
      details: siteOpen
        ? 'Dark has opened the gates!'
        : `Dark has closed the gates. Message: "${closureMessage || 'Default closure message'}"`,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: siteOpen
        ? 'Dark has opened the gates!'
        : 'Dark has closed the gates.',
      siteOpen
    });
  } catch (err) {
    console.error('System toggle error:', err);
    res.status(500).json({ success: false, message: 'Dark could not toggle the site.' });
  }
});

// GET /api/system/status - get site status
router.get('/status', async (req, res) => {
  try {
    const db = req.app.get('db');
    const settingsDoc = await db.collection('settings').doc('global').get();

    if (!settingsDoc.exists) {
      return res.json({
        success: true,
        siteOpen: true,
        closureMessage: ''
      });
    }

    const settings = settingsDoc.data();
    res.json({
      success: true,
      siteOpen: settings.siteOpen !== false,
      closureMessage: settings.closureMessage || ''
    });
  } catch (err) {
    console.error('System status error:', err);
    res.status(500).json({ success: false, message: 'Dark could not check site status.' });
  }
});

module.exports = router;
