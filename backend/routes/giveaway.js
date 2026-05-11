const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/adminAuth');
const siteGuard = require('../middleware/siteGuard');
const { generateTokenBatch } = require('../utils/tokenGenerator');

// ═══════════════════════════════════════
// PUBLIC ROUTES (behind site guard)
// ═══════════════════════════════════════

// GET /api/giveaway/admin/all - get all giveaways including drafts (admin)
// MUST be before /:id routes to prevent 'admin' being matched as an ID
router.get('/admin/all', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const snapshot = await db.collection('giveaways')
      .orderBy('createdAt', 'desc')
      .get();

    const giveaways = [];
    for (const doc of snapshot.docs) {
      const data = doc.data();
      const entriesSnapshot = await db.collection('giveaways').doc(doc.id)
        .collection('entries').get();
      giveaways.push({ id: doc.id, ...data, entryCount: entriesSnapshot.size });
    }

    res.json({ success: true, giveaways });
  } catch (err) {
    console.error('Admin list giveaways error:', err);
    res.status(500).json({ success: false, message: 'Dark could not fetch giveaways.' });
  }
});

// GET /api/giveaway - list all published giveaways
router.get('/', siteGuard, async (req, res) => {
  try {
    const db = req.app.get('db');
    const snapshot = await db.collection('giveaways')
      .orderBy('createdAt', 'desc')
      .get();

    const giveaways = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      // Only show active and closed giveaways publicly
      if (data.status === 'active' || data.status === 'closed') {
        giveaways.push({ id: doc.id, ...data });
      }
    });

    res.json({ success: true, giveaways });
  } catch (err) {
    console.error('List giveaways error:', err);
    res.status(500).json({ success: false, message: 'Dark could not fetch giveaways.' });
  }
});

// GET /api/giveaway/:id - get single giveaway
router.get('/:id', siteGuard, async (req, res) => {
  try {
    const db = req.app.get('db');
    const doc = await db.collection('giveaways').doc(req.params.id).get();

    if (!doc.exists) {
      return res.status(404).json({ success: false, message: 'Dark says: Giveaway not found.' });
    }

    const data = doc.data();
    if (data.status === 'draft') {
      return res.status(404).json({ success: false, message: 'Dark says: This giveaway is not yet available.' });
    }

    // Get entries count
    const entriesSnapshot = await db.collection('giveaways').doc(req.params.id)
      .collection('entries').get();

    res.json({
      success: true,
      giveaway: { id: doc.id, ...data, entryCount: entriesSnapshot.size }
    });
  } catch (err) {
    console.error('Get giveaway error:', err);
    res.status(500).json({ success: false, message: 'Dark could not fetch this giveaway.' });
  }
});

// GET /api/giveaway/:id/entries - get entries for a giveaway
router.get('/:id/entries', siteGuard, async (req, res) => {
  try {
    const db = req.app.get('db');
    const snapshot = await db.collection('giveaways').doc(req.params.id)
      .collection('entries').orderBy('enteredAt', 'desc').get();

    const entries = [];
    snapshot.forEach(doc => {
      entries.push({ id: doc.id, ...doc.data() });
    });

    res.json({ success: true, entries });
  } catch (err) {
    console.error('Get entries error:', err);
    res.status(500).json({ success: false, message: 'Dark could not fetch entries.' });
  }
});

// POST /api/giveaway/:id/enter - enter a giveaway
router.post('/:id/enter', siteGuard, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { tornName, tornId, token } = req.body;

    if (!tornName || !tornId) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: Please provide your Torn name and ID.'
      });
    }

    // Get giveaway
    const giveawayDoc = await db.collection('giveaways').doc(req.params.id).get();
    if (!giveawayDoc.exists) {
      return res.status(404).json({ success: false, message: 'Giveaway not found.' });
    }

    const giveaway = giveawayDoc.data();

    // Check giveaway is active
    if (giveaway.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Dark says: This giveaway is not currently accepting entries.'
      });
    }

    // Check if giveaway end time has passed
    if (giveaway.endsAt && new Date(giveaway.endsAt) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: This giveaway has ended.'
      });
    }

    // Check invite-only token
    if (giveaway.inviteOnly) {
      if (!token) {
        return res.status(403).json({
          success: false,
          message: 'Dark says: This giveaway requires an invite token.'
        });
      }

      // Validate token
      const tokenSnapshot = await db.collection('giveaways').doc(req.params.id)
        .collection('tokens').where('token', '==', token).limit(1).get();

      if (tokenSnapshot.empty) {
        return res.status(403).json({
          success: false,
          message: 'Dark says: Invalid invite token.'
        });
      }

      const tokenDoc = tokenSnapshot.docs[0];
      const tokenData = tokenDoc.data();

      if (tokenData.redeemed) {
        return res.status(403).json({
          success: false,
          message: 'Dark says: This invite token has already been used.'
        });
      }

      // Mark token as redeemed
      await tokenDoc.ref.update({
        redeemed: true,
        redeemedBy: `${tornName} [${tornId}]`,
        redeemedAt: new Date().toISOString()
      });
    }

    // Check for duplicate entry
    const existingEntry = await db.collection('giveaways').doc(req.params.id)
      .collection('entries')
      .where('tornId', '==', tornId)
      .limit(1)
      .get();

    if (!existingEntry.empty) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: You have already entered this giveaway!'
      });
    }

    // Create entry
    const entry = {
      tornName,
      tornId,
      enteredAt: new Date().toISOString()
    };

    await db.collection('giveaways').doc(req.params.id)
      .collection('entries').add(entry);

    // Public audit log
    await db.collection('auditLogs').add({
      type: 'ENTRY_SUBMITTED',
      visibility: 'public',
      giveawayId: req.params.id,
      giveawayName: giveaway.name,
      details: `${tornName} [${tornId}] entered "${giveaway.name}"`,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Dark has accepted your entry, ${tornName}! Good luck!`
    });
  } catch (err) {
    console.error('Enter giveaway error:', err);
    res.status(500).json({ success: false, message: 'Dark could not process your entry.' });
  }
});

// GET /api/giveaway/:id/validate-token/:token - validate an invite token
router.get('/:id/validate-token/:token', siteGuard, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { id, token } = req.params;

    const tokenSnapshot = await db.collection('giveaways').doc(id)
      .collection('tokens').where('token', '==', token).limit(1).get();

    if (tokenSnapshot.empty) {
      return res.json({ success: true, valid: false, reason: 'Token not found.' });
    }

    const tokenData = tokenSnapshot.docs[0].data();

    // Increment opened count
    await tokenSnapshot.docs[0].ref.update({
      openedCount: (tokenData.openedCount || 0) + 1
    });

    if (tokenData.redeemed) {
      return res.json({ success: true, valid: false, reason: 'Token already redeemed.' });
    }

    res.json({ success: true, valid: true });
  } catch (err) {
    console.error('Validate token error:', err);
    res.status(500).json({ success: false, message: 'Dark could not validate the token.' });
  }
});

// ═══════════════════════════════════════
// ADMIN ROUTES
// ═══════════════════════════════════════

// POST /api/giveaway/create - create a new giveaway (admin)
router.post('/create', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const {
      name, description, entriesPerPerson, duration, numberOfWinners,
      prize, prizeImage, eligibility, customRules, inviteOnly, commentsEnabled
    } = req.body;

    if (!name || !prize) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: Giveaway name and prize are required.'
      });
    }

    const now = new Date();
    const endsAt = duration ? new Date(now.getTime() + duration * 60 * 60 * 1000).toISOString() : null;

    const giveaway = {
      name,
      description: description || '',
      entriesPerPerson: entriesPerPerson || 1,
      duration: duration || null,
      numberOfWinners: numberOfWinners || 1,
      prize,
      prizeImage: prizeImage || '',
      eligibility: eligibility || '',
      customRules: customRules || '',
      inviteOnly: inviteOnly || false,
      commentsEnabled: commentsEnabled !== false,
      status: 'draft',
      winners: [],
      createdAt: now.toISOString(),
      endsAt
    };

    const docRef = await db.collection('giveaways').add(giveaway);

    // Admin audit log
    await db.collection('auditLogs').add({
      type: 'GIVEAWAY_CREATED',
      visibility: 'admin',
      giveawayId: docRef.id,
      details: `Created giveaway "${name}"`,
      timestamp: now.toISOString()
    });

    res.json({
      success: true,
      message: `Dark has crafted a new giveaway: "${name}"`,
      giveaway: { id: docRef.id, ...giveaway }
    });
  } catch (err) {
    console.error('Create giveaway error:', err);
    res.status(500).json({ success: false, message: 'Dark could not create the giveaway.' });
  }
});

// PUT /api/giveaway/:id - edit giveaway (admin)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const updates = req.body;
    delete updates.id; // prevent overwriting ID

    // Get existing giveaway for reference
    const existingDoc = await db.collection('giveaways').doc(req.params.id).get();
    const existing = existingDoc.data();

    // Recalculate endsAt if duration was changed
    const newDuration = updates.duration ? Number(updates.duration) : null;
    const oldDuration = existing.duration ? Number(existing.duration) : null;
    if (newDuration !== oldDuration) {
      if (newDuration) {
        // Use publishedAt as base, or now() if not yet published
        const baseTime = existing.publishedAt ? new Date(existing.publishedAt) : new Date();
        updates.endsAt = new Date(baseTime.getTime() + newDuration * 60 * 60 * 1000).toISOString();
        updates.duration = newDuration;
      } else {
        updates.endsAt = null;
        updates.duration = null;
      }
    }

    await db.collection('giveaways').doc(req.params.id).update({
      ...updates,
      updatedAt: new Date().toISOString()
    });

    // Admin audit log with giveaway name
    await db.collection('auditLogs').add({
      type: 'GIVEAWAY_EDITED',
      visibility: 'admin',
      giveawayId: req.params.id,
      giveawayName: existing.name,
      details: `Edited "${existing.name}" - fields: ${Object.keys(updates).join(', ')}`,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: 'Dark has updated the giveaway.' });
  } catch (err) {
    console.error('Edit giveaway error:', err);
    res.status(500).json({ success: false, message: 'Dark could not update the giveaway.' });
  }
});

// DELETE /api/giveaway/:id - delete giveaway (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');

    // Get giveaway name for logging
    const doc = await db.collection('giveaways').doc(req.params.id).get();
    const giveawayName = doc.exists ? doc.data().name : 'Unknown';

    // Delete subcollections (entries, tokens, comments)
    const subcollections = ['entries', 'tokens', 'comments'];
    for (const sub of subcollections) {
      const subSnapshot = await db.collection('giveaways').doc(req.params.id)
        .collection(sub).get();
      const batch = db.batch();
      subSnapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    }

    await db.collection('giveaways').doc(req.params.id).delete();

    // Admin audit log
    await db.collection('auditLogs').add({
      type: 'GIVEAWAY_DELETED',
      visibility: 'admin',
      details: `Deleted giveaway "${giveawayName}"`,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: `Dark has removed the giveaway: "${giveawayName}"` });
  } catch (err) {
    console.error('Delete giveaway error:', err);
    res.status(500).json({ success: false, message: 'Dark could not delete the giveaway.' });
  }
});

// POST /api/giveaway/:id/publish - publish or unpublish (admin)
router.post('/:id/publish', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { status } = req.body; // 'active' or 'draft'

    // Get existing giveaway data for duration
    const existingDoc = await db.collection('giveaways').doc(req.params.id).get();
    const existing = existingDoc.data();

    const now = new Date();
    const updateData = {
      status: status || 'active'
    };

    if (status === 'active') {
      updateData.publishedAt = now.toISOString();
      // Recalculate endsAt from publish time if duration exists
      if (existing.duration) {
        updateData.endsAt = new Date(now.getTime() + Number(existing.duration) * 60 * 60 * 1000).toISOString();
      }
    } else {
      updateData.publishedAt = null;
      updateData.endsAt = null; // Clear endsAt when unpublishing
    }

    await db.collection('giveaways').doc(req.params.id).update(updateData);

    const action = status === 'active' ? 'published' : 'unpublished';

    // Audit log for both publish and unpublish
    const doc = await db.collection('giveaways').doc(req.params.id).get();
    const data = doc.data();

    if (status === 'active') {
      await db.collection('auditLogs').add({
        type: 'GIVEAWAY_PUBLISHED',
        visibility: 'public',
        giveawayId: req.params.id,
        giveawayName: data.name,
        details: `Dark has published "${data.name}" - come and enter!`,
        timestamp: new Date().toISOString()
      });
    } else {
      await db.collection('auditLogs').add({
        type: 'GIVEAWAY_UNPUBLISHED',
        visibility: 'admin',
        giveawayId: req.params.id,
        giveawayName: data.name,
        details: `Dark has unpublished "${data.name}" - it's back to draft.`,
        timestamp: new Date().toISOString()
      });
    }

    res.json({ success: true, message: `Dark has ${action} the giveaway.` });
  } catch (err) {
    console.error('Publish giveaway error:', err);
    res.status(500).json({ success: false, message: 'Dark could not update giveaway status.' });
  }
});

// POST /api/giveaway/:id/close - close giveaway (admin)
router.post('/:id/close', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');

    const doc = await db.collection('giveaways').doc(req.params.id).get();
    const data = doc.data();

    await db.collection('giveaways').doc(req.params.id).update({
      status: 'closed',
      closedAt: new Date().toISOString()
    });

    // Public audit log
    await db.collection('auditLogs').add({
      type: 'GIVEAWAY_CLOSED',
      visibility: 'public',
      giveawayId: req.params.id,
      giveawayName: data.name,
      details: `Dark has closed "${data.name}". No more entries!`,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: `Dark has closed the giveaway.` });
  } catch (err) {
    console.error('Close giveaway error:', err);
    res.status(500).json({ success: false, message: 'Dark could not close the giveaway.' });
  }
});

// POST /api/giveaway/:id/draw - draw random winners (admin)
router.post('/:id/draw', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');

    const giveawayDoc = await db.collection('giveaways').doc(req.params.id).get();
    if (!giveawayDoc.exists) {
      return res.status(404).json({ success: false, message: 'Giveaway not found.' });
    }

    const giveaway = giveawayDoc.data();
    const numberOfWinners = giveaway.numberOfWinners || 1;

    // Get all entries
    const entriesSnapshot = await db.collection('giveaways').doc(req.params.id)
      .collection('entries').get();

    const entries = [];
    entriesSnapshot.forEach(doc => entries.push({ id: doc.id, ...doc.data() }));

    if (entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: No entries to draw from!'
      });
    }

    // Fisher-Yates shuffle
    const shuffled = [...entries];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const winners = shuffled.slice(0, Math.min(numberOfWinners, shuffled.length));

    // Store winners
    await db.collection('giveaways').doc(req.params.id).update({
      winners: winners.map(w => ({
        tornName: w.tornName,
        tornId: w.tornId,
        drawnAt: new Date().toISOString()
      })),
      drawnAt: new Date().toISOString()
    });

    // Public audit log
    const winnerNames = winners.map(w => `${w.tornName} [${w.tornId}]`).join(', ');
    await db.collection('auditLogs').add({
      type: 'WINNER_DRAWN',
      visibility: 'public',
      giveawayId: req.params.id,
      giveawayName: giveaway.name,
      details: `Dark has chosen the winner(s) for "${giveaway.name}": ${winnerNames}`,
      timestamp: new Date().toISOString(),
      metadata: {
        eligiblePool: entries.length,
        winnersSelected: winners.length
      }
    });

    const winnerDisplay = winners.map(w => `${w.tornName} [${w.tornId}]`).join(', ');
    res.json({
      success: true,
      message: `Dark has spoken! ${winners.length} winner(s) selected.\n\nWinners: ${winnerDisplay}\nTotal entries: ${entries.length}`,
      winners,
      totalEntries: entries.length
    });
  } catch (err) {
    console.error('Draw winners error:', err);
    res.status(500).json({ success: false, message: 'Dark could not draw winners.' });
  }
});

// POST /api/giveaway/:id/reroll - reroll one or more winners (admin)
router.post('/:id/reroll', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { reason, winnersToReroll } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: A reason is required for rerolling!'
      });
    }

    const giveawayDoc = await db.collection('giveaways').doc(req.params.id).get();
    const giveaway = giveawayDoc.data();
    const currentWinners = giveaway.winners || [];

    // Get all entries
    const entriesSnapshot = await db.collection('giveaways').doc(req.params.id)
      .collection('entries').get();

    const entries = [];
    entriesSnapshot.forEach(doc => entries.push({ id: doc.id, ...doc.data() }));

    // Determine which winners to replace
    const idsToReroll = winnersToReroll || currentWinners.map(w => w.tornId);
    const keepWinners = currentWinners.filter(w => !idsToReroll.includes(w.tornId));
    const existingWinnerIds = currentWinners.map(w => w.tornId);

    // Filter out existing winners from pool
    const eligiblePool = entries.filter(e => !existingWinnerIds.includes(e.tornId) ||
      idsToReroll.includes(e.tornId));

    // Remove the rerolled winners from pool too
    const trulyEligible = eligiblePool.filter(e => !idsToReroll.includes(e.tornId));
    const numToSelect = idsToReroll.length;

    if (trulyEligible.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: No eligible participants left to replace with!'
      });
    }

    // Shuffle & pick
    const shuffled = [...trulyEligible];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const newWinners = shuffled.slice(0, Math.min(numToSelect, shuffled.length)).map(w => ({
      tornName: w.tornName,
      tornId: w.tornId,
      drawnAt: new Date().toISOString(),
      rerolled: true
    }));

    const finalWinners = [...keepWinners, ...newWinners];

    await db.collection('giveaways').doc(req.params.id).update({
      winners: finalWinners,
      lastRerollAt: new Date().toISOString()
    });

    // Public audit log with reason
    const rerolledNames = newWinners.map(w => `${w.tornName} [${w.tornId}]`).join(', ');
    await db.collection('auditLogs').add({
      type: 'WINNER_REROLLED',
      visibility: 'public',
      giveawayId: req.params.id,
      giveawayName: giveaway.name,
      details: `Dark rerolled winner(s) for "${giveaway.name}". New winner(s): ${rerolledNames}. Reason: ${reason}`,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Dark has rerolled the winners.',
      winners: finalWinners,
      reason
    });
  } catch (err) {
    console.error('Reroll error:', err);
    res.status(500).json({ success: false, message: 'Dark could not reroll.' });
  }
});

// POST /api/giveaway/:id/select-winner - manual winner selection (admin)
router.post('/:id/select-winner', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { tornName, tornId } = req.body;

    if (!tornName || !tornId) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: Please provide winner name and ID.'
      });
    }

    const giveawayDoc = await db.collection('giveaways').doc(req.params.id).get();
    const giveaway = giveawayDoc.data();
    const currentWinners = giveaway.winners || [];

    const newWinner = {
      tornName,
      tornId,
      drawnAt: new Date().toISOString(),
      manual: true
    };

    const updatedWinners = [...currentWinners, newWinner];

    await db.collection('giveaways').doc(req.params.id).update({
      winners: updatedWinners
    });

    // Public audit log
    await db.collection('auditLogs').add({
      type: 'WINNER_SELECTED_MANUALLY',
      visibility: 'public',
      giveawayId: req.params.id,
      giveawayName: giveaway.name,
      details: `Dark has manually selected ${tornName} [${tornId}] as a winner for "${giveaway.name}"`,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Dark has declared ${tornName} a winner!`,
      winners: updatedWinners
    });
  } catch (err) {
    console.error('Select winner error:', err);
    res.status(500).json({ success: false, message: 'Dark could not select the winner.' });
  }
});

// POST /api/giveaway/:id/generate-tokens - generate invite tokens (admin)
router.post('/:id/generate-tokens', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { count } = req.body;
    const numTokens = Math.min(count || 1, 50);

    const tokens = generateTokenBatch(numTokens);

    // Get giveaway for expiry
    const giveawayDoc = await db.collection('giveaways').doc(req.params.id).get();
    const giveaway = giveawayDoc.data();

    const batch = db.batch();
    tokens.forEach(token => {
      const ref = db.collection('giveaways').doc(req.params.id).collection('tokens').doc();
      batch.set(ref, {
        token,
        redeemed: false,
        redeemedBy: null,
        redeemedAt: null,
        openedCount: 0,
        expiresAt: giveaway.endsAt || null,
        createdAt: new Date().toISOString()
      });
    });

    await batch.commit();

    // Admin audit log
    await db.collection('auditLogs').add({
      type: 'TOKENS_GENERATED',
      visibility: 'admin',
      giveawayId: req.params.id,
      details: `Generated ${numTokens} invite tokens for "${giveaway.name}"`,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Dark has forged ${numTokens} invite token(s).`,
      tokens
    });
  } catch (err) {
    console.error('Generate tokens error:', err);
    res.status(500).json({ success: false, message: 'Dark could not generate tokens.' });
  }
});

// GET /api/giveaway/:id/tokens - list tokens for a giveaway (admin)
router.get('/:id/tokens', adminAuth, async (req, res) => {
  try {
    const db = req.app.get('db');
    const snapshot = await db.collection('giveaways').doc(req.params.id)
      .collection('tokens').orderBy('createdAt', 'desc').get();

    const tokens = [];
    snapshot.forEach(doc => tokens.push({ id: doc.id, ...doc.data() }));

    res.json({ success: true, tokens });
  } catch (err) {
    console.error('List tokens error:', err);
    res.status(500).json({ success: false, message: 'Dark could not fetch tokens.' });
  }
});

// ═══════════════════════════════════════
// COMMENTS (behind site guard)
// ═══════════════════════════════════════

// GET /api/giveaway/:id/comments
router.get('/:id/comments', siteGuard, async (req, res) => {
  try {
    const db = req.app.get('db');
    const snapshot = await db.collection('giveaways').doc(req.params.id)
      .collection('comments').orderBy('createdAt', 'asc').get();

    const comments = [];
    snapshot.forEach(doc => comments.push({ id: doc.id, ...doc.data() }));

    res.json({ success: true, comments });
  } catch (err) {
    console.error('Get comments error:', err);
    res.status(500).json({ success: false, message: 'Dark could not fetch comments.' });
  }
});

// POST /api/giveaway/:id/comments
router.post('/:id/comments', siteGuard, async (req, res) => {
  try {
    const db = req.app.get('db');
    const { tornName, tornId, text } = req.body;

    if (!tornName || !tornId || !text) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: Name, ID, and comment text are required.'
      });
    }

    if (text.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Dark says: Keep it under 500 characters!'
      });
    }

    // Check giveaway has comments enabled
    const giveawayDoc = await db.collection('giveaways').doc(req.params.id).get();
    if (!giveawayDoc.exists) {
      return res.status(404).json({ success: false, message: 'Giveaway not found.' });
    }

    const giveaway = giveawayDoc.data();
    if (!giveaway.commentsEnabled) {
      return res.status(403).json({
        success: false,
        message: 'Dark says: Comments are disabled for this giveaway.'
      });
    }

    // Check cooldown (20 seconds) - simple query to avoid composite index
    const recentComment = await db.collection('giveaways').doc(req.params.id)
      .collection('comments')
      .where('tornId', '==', tornId)
      .get();

    if (!recentComment.empty) {
      // Find the most recent comment in memory
      let latestTime = 0;
      recentComment.forEach(doc => {
        const t = new Date(doc.data().createdAt).getTime();
        if (t > latestTime) latestTime = t;
      });
      const timeSince = Date.now() - latestTime;
      const cooldown = 20000; // 20 seconds

      if (timeSince < cooldown) {
        const remaining = Math.ceil((cooldown - timeSince) / 1000);
        return res.status(429).json({
          success: false,
          message: `Dark says: Wait ${remaining}s before commenting again.`
        });
      }
    }

    const comment = {
      tornName,
      tornId,
      text,
      createdAt: new Date().toISOString()
    };

    await db.collection('giveaways').doc(req.params.id)
      .collection('comments').add(comment);

    res.json({ success: true, message: 'Comment posted!', comment });
  } catch (err) {
    console.error('Post comment error:', err);
    res.status(500).json({ success: false, message: 'Dark could not post the comment.' });
  }
});


module.exports = router;
