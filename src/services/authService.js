const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function adminLogin(username, password) {
  const res = await fetch(`${API_URL}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  return res.json();
}

export async function adminVerify(token) {
  const res = await fetch(`${API_URL}/admin/verify`, {
    headers: { 'x-admin-token': token }
  });
  return res.json();
}

export async function getAdminAuditLogs(token) {
  const res = await fetch(`${API_URL}/admin/audit-logs`, {
    headers: { 'x-admin-token': token }
  });
  return res.json();
}
