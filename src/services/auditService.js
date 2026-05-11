import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from './firebase';

export async function getPublicLogs(limitCount = 50) {
  try {
    const logsRef = collection(db, 'auditLogs');
    const q = query(
      logsRef,
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );

    const snapshot = await getDocs(q);
    const logs = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      // Filter public logs client-side to avoid composite index requirement
      if (data.visibility === 'public') {
        logs.push({ id: doc.id, ...data });
      }
    });

    return { success: true, logs };
  } catch (err) {
    console.error('Error fetching public logs:', err);
    return { success: false, logs: [], error: err.message };
  }
}
