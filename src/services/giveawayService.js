const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function getGiveaways() {
  const res = await fetch(`${API_URL}/giveaway`);
  return res.json();
}

export async function getGiveaway(id) {
  const res = await fetch(`${API_URL}/giveaway/${id}`);
  return res.json();
}

export async function enterGiveaway(id, { tornName, tornId, token }) {
  const res = await fetch(`${API_URL}/giveaway/${id}/enter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tornName, tornId, token })
  });
  return res.json();
}

export async function getEntries(id) {
  const res = await fetch(`${API_URL}/giveaway/${id}/entries`);
  return res.json();
}

export async function validateToken(giveawayId, token) {
  const res = await fetch(`${API_URL}/giveaway/${giveawayId}/validate-token/${token}`);
  return res.json();
}

export async function getComments(id) {
  const res = await fetch(`${API_URL}/giveaway/${id}/comments`);
  return res.json();
}

export async function postComment(id, { tornName, tornId, text }) {
  const res = await fetch(`${API_URL}/giveaway/${id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tornName, tornId, text })
  });
  return res.json();
}

export async function getSiteStatus() {
  const res = await fetch(`${API_URL}/system/status`);
  return res.json();
}

// ═══════════════════════════════════════
// ADMIN GIVEAWAY FUNCTIONS
// ═══════════════════════════════════════

export async function createGiveaway(data, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken
    },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function editGiveaway(id, data, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken
    },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function deleteGiveaway(id, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}`, {
    method: 'DELETE',
    headers: { 'x-admin-token': adminToken }
  });
  return res.json();
}

export async function publishGiveaway(id, status, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken
    },
    body: JSON.stringify({ status })
  });
  return res.json();
}

export async function closeGiveaway(id, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}/close`, {
    method: 'POST',
    headers: { 'x-admin-token': adminToken }
  });
  return res.json();
}

export async function drawWinners(id, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}/draw`, {
    method: 'POST',
    headers: { 'x-admin-token': adminToken }
  });
  return res.json();
}

export async function rerollWinners(id, data, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}/reroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken
    },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function selectWinner(id, data, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}/select-winner`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken
    },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function generateTokens(id, count, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}/generate-tokens`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken
    },
    body: JSON.stringify({ count })
  });
  return res.json();
}

export async function getTokens(id, adminToken) {
  const res = await fetch(`${API_URL}/giveaway/${id}/tokens`, {
    headers: { 'x-admin-token': adminToken }
  });
  return res.json();
}

export async function getAllGiveawaysAdmin(adminToken) {
  const res = await fetch(`${API_URL}/giveaway/admin/all`, {
    headers: { 'x-admin-token': adminToken }
  });
  return res.json();
}

export async function toggleSite(siteOpen, closureMessage, adminToken) {
  const res = await fetch(`${API_URL}/system/toggle`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': adminToken
    },
    body: JSON.stringify({ siteOpen, closureMessage })
  });
  return res.json();
}

export async function clearPublicLogs(adminToken) {
  const res = await fetch(`${API_URL}/admin/clear-public-logs`, {
    method: 'POST',
    headers: { 'x-admin-token': adminToken }
  });
  return res.json();
}
