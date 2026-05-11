const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { adminAuth, generateAdminToken } = require('../middleware/adminAuth');

// POST /api/admin/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: Username and password are required.'
      });
    }

    if (username !== process.env.ADMIN_USERNAME) {
      // Log failed login attempt
      const db = req.app.get('db');
      await db.collection('auditLogs').add({
        type: 'ADMIN_LOGIN_FAILED',
        visibility: 'admin',
        details: `Failed login attempt with username: ${username}`,
        timestamp: new Date().toISOString(),
        ip: req.ip
      });

      return res.status(401).json({
        success: false,
        message: 'Dark says: Invalid credentials.'
      });
    }

    const isValidPassword = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);

    if (!isValidPassword) {
      const db = req.app.get('db');
      await db.collection('auditLogs').add({
        type: 'ADMIN_LOGIN_FAILED',
        visibility: 'admin',
        details: `Failed login attempt (wrong password)`,
        timestamp: new Date().toISOString(),
        ip: req.ip
      });

      return res.status(401).json({
        success: false,
        message: 'Dark says: Invalid credentials.'
      });
    }

    const token = generateAdminToken(username);

    // Log successful login
    const db = req.app.get('db');
    await db.collection('auditLogs').add({
      type: 'ADMIN_LOGIN_SUCCESS',
      visibility: 'admin',
      details: 'Admin logged in successfully',
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Dark welcomes you, master.',
      token
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({
      success: false,
      message: 'Dark encountered an error during login.'
    });
  }
});

// GET /api/admin/verify
router.get('/verify', adminAuth, (req, res) => {
  res.json({
    success: true,
    message: 'Dark recognizes you.',
    admin: req.adminUser
  });
});

// GET /api/admin/audit-logs
router.get('/audit-logs', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const logsSnapshot = await db.collection('auditLogs').get();

    const logs = [];
    logsSnapshot.forEach(doc => {
      logs.push({ id: doc.id, ...doc.data() });
    });

    logs.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));

    return res.json({ success: true, logs: logs.slice(0, 200) });
  } catch (err) {
    console.error('Audit logs error:', err.stack || err.message || err);
    return res.status(500).json({
      success: false,
      message: 'Dark could not retrieve audit logs.'
    });
  }
});

// POST /api/admin/clear-public-logs - clear all public audit logs
router.post('/clear-public-logs', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const snapshot = await db.collection('auditLogs')
      .where('visibility', '==', 'public')
      .get();

    // Delete in batches of 500 (Firestore limit)
    const docs = snapshot.docs;
    while (docs.length > 0) {
      const batch = db.batch();
      const chunk = docs.splice(0, 500);
      chunk.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    }

    // Log the clear action
    await db.collection('auditLogs').add({
      type: 'LOGS_CLEARED',
      visibility: 'admin',
      details: `Dark cleared ${snapshot.size} public log entries.`,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: `Dark cleared ${snapshot.size} public logs.` });
  } catch (err) {
    console.error('Clear logs error:', err);
    res.status(500).json({ success: false, message: 'Dark could not clear public logs.' });
  }
});

module.exports = router;
