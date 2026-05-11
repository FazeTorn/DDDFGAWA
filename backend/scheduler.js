/**
 * Auto-Draw Scheduler
 * Checks every 60 seconds for active giveaways whose timer has expired
 * and automatically draws winners using the same fair selection logic.
 */

function startScheduler(db) {
  const INTERVAL_MS = 60 * 1000; // Check every 60 seconds

  console.log('   Auto-draw scheduler started (checks every 60s)\n');

  async function checkExpiredGiveaways() {
    try {
      // Get all giveaways — filter in memory to avoid composite index
      const snapshot = await db.collection('giveaways').get();

      const now = new Date();

      for (const doc of snapshot.docs) {
        const giveaway = doc.data();
        const giveawayId = doc.id;

        // Skip if not active, no endsAt, already has winners, or hasn't expired yet
        if (giveaway.status !== 'active') continue;
        if (!giveaway.endsAt) continue;
        if (giveaway.winners && giveaway.winners.length > 0) continue;
        if (new Date(giveaway.endsAt) > now) continue;

        // This giveaway has expired — auto-draw!
        console.log(`[Auto-Draw] Timer expired for "${giveaway.name}" — drawing winners...`);

        try {
          await autoDrawWinners(db, giveawayId, giveaway);
        } catch (drawErr) {
          console.error(`[Auto-Draw] Failed to draw for "${giveaway.name}":`, drawErr.message);
        }
      }
    } catch (err) {
      console.error('[Auto-Draw] Scheduler check failed:', err.message);
    }
  }

  async function autoDrawWinners(db, giveawayId, giveaway) {
    const numberOfWinners = giveaway.numberOfWinners || 1;

    // Get all entries
    const entriesSnapshot = await db.collection('giveaways').doc(giveawayId)
      .collection('entries').get();

    const entries = [];
    entriesSnapshot.forEach(doc => entries.push({ id: doc.id, ...doc.data() }));

    if (entries.length === 0) {
      console.log(`[Auto-Draw] No entries for "${giveaway.name}" — closing without winners.`);

      await db.collection('giveaways').doc(giveawayId).update({
        status: 'closed',
        closedAt: new Date().toISOString()
      });

      await db.collection('auditLogs').add({
        type: 'GIVEAWAY_AUTO_CLOSED',
        visibility: 'public',
        giveawayId,
        giveawayName: giveaway.name,
        details: `Dark's timer expired for "${giveaway.name}" — no entries received. Giveaway closed.`,
        timestamp: new Date().toISOString()
      });
      return;
    }

    // Fisher-Yates shuffle — same fair algorithm as manual draw
    const shuffled = [...entries];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const winners = shuffled.slice(0, Math.min(numberOfWinners, shuffled.length));

    // Store winners and close the giveaway
    await db.collection('giveaways').doc(giveawayId).update({
      winners: winners.map(w => ({
        tornName: w.tornName,
        tornId: w.tornId,
        drawnAt: new Date().toISOString(),
        auto: true
      })),
      drawnAt: new Date().toISOString(),
      status: 'closed',
      closedAt: new Date().toISOString()
    });

    // Public audit log
    const winnerNames = winners.map(w => `${w.tornName} [${w.tornId}]`).join(', ');
    await db.collection('auditLogs').add({
      type: 'WINNER_AUTO_DRAWN',
      visibility: 'public',
      giveawayId,
      giveawayName: giveaway.name,
      details: `Dark's timer expired! Auto-drawn winner(s) for "${giveaway.name}": ${winnerNames}`,
      timestamp: new Date().toISOString(),
      metadata: {
        eligiblePool: entries.length,
        winnersSelected: winners.length
      }
    });

    console.log(`[Auto-Draw] Drew ${winners.length} winner(s) for "${giveaway.name}": ${winnerNames}`);
  }

  // Run immediately on startup, then every 60 seconds
  checkExpiredGiveaways();
  setInterval(checkExpiredGiveaways, INTERVAL_MS);
}

module.exports = { startScheduler };
