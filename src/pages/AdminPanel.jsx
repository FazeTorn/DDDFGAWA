import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import {
  getAllGiveawaysAdmin, createGiveaway, editGiveaway, deleteGiveaway,
  publishGiveaway, closeGiveaway, drawWinners, rerollWinners,
  selectWinner, generateTokens, getTokens, toggleSite, getSiteStatus,
  clearPublicLogs
} from '../services/giveawayService';
import { getAdminAuditLogs } from '../services/authService';
import Modal from '../components/ui/Modal';
import Loader from '../components/ui/Loader';
import AuditLogCard from '../components/ui/AuditLogCard';
import { useSkull } from '../hooks/useSkull';
import {
  Gift, Users, Star, Lock, Trophy, Plus, Pencil, Trash2,
  Megaphone, EyeOff, XCircle, Dices, RefreshCw, Crown, Ticket,
  Copy, ClipboardList, Power, PowerOff, CircleDot, CircleX, Eraser
} from 'lucide-react';
import './AdminPanel.css';

export default function AdminPanel() {
  const { adminToken } = useUser();
  const skull = useSkull();
  const [giveaways, setGiveaways] = useState([]);
  const [loading, setLoading] = useState(true);
  const [siteOpen, setSiteOpen] = useState(true);
  const [closureMessage, setClosureMessage] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('giveaways');

  // Modal states
  const [modalInfo, setModalInfo] = useState({ open: false, title: '', message: '' });
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState({ open: false, giveaway: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, giveaway: null });
  const [drawModal, setDrawModal] = useState({ open: false, giveaway: null });
  const [rerollModal, setRerollModal] = useState({ open: false, giveaway: null });
  const [selectWinnerModal, setSelectWinnerModal] = useState({ open: false, giveaway: null });
  const [tokenModal, setTokenModal] = useState({ open: false, giveaway: null, tokens: [], loading: false });
  const [killSwitchModal, setKillSwitchModal] = useState(false);

  // Form states
  const [form, setForm] = useState({
    name: '', description: '', entriesPerPerson: 1, duration: '',
    numberOfWinners: 1, prize: '', prizeImage: '', eligibility: '',
    customRules: '', inviteOnly: false, commentsEnabled: true
  });
  const [rerollReason, setRerollReason] = useState('');
  const [manualWinner, setManualWinner] = useState({ tornName: '', tornId: '' });
  const [tokenCount, setTokenCount] = useState(5);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [giveawaysRes, statusRes, logsRes] = await Promise.all([
        getAllGiveawaysAdmin(adminToken),
        getSiteStatus(),
        getAdminAuditLogs(adminToken)
      ]);

      if (giveawaysRes.success) setGiveaways(giveawaysRes.giveaways);
      if (statusRes.success) {
        setSiteOpen(statusRes.siteOpen);
        setClosureMessage(statusRes.closureMessage);
      }
      if (logsRes.success) setAuditLogs(logsRes.logs);
    } catch (err) {
      console.error('Load data error:', err);
    } finally {
      setLoading(false);
    }
  };

  const showResult = (title, message) => {
    setModalInfo({ open: true, title, message });
  };

  // ═══════ CREATE ═══════
  const resetForm = () => {
    setForm({
      name: '', description: '', entriesPerPerson: 1, duration: '',
      numberOfWinners: 1, prize: '', prizeImage: '', eligibility: '',
      customRules: '', inviteOnly: false, commentsEnabled: true
    });
  };

  const handleCreate = async () => {
    if (!form.name || !form.prize) {
      showResult('Missing Fields', 'Dark needs at least a name and prize.');
      return;
    }
    setActionLoading(true);
    try {
      const result = await createGiveaway(form, adminToken);
      if (result.success) {
        showResult('Created!', result.message);
        setCreateModal(false);
        resetForm();
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to create giveaway.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ EDIT ═══════
  const openEdit = (g) => {
    setForm({
      name: g.name, description: g.description || '', entriesPerPerson: g.entriesPerPerson || 1,
      duration: g.duration || '', numberOfWinners: g.numberOfWinners || 1, prize: g.prize,
      prizeImage: g.prizeImage || '', eligibility: g.eligibility || '',
      customRules: g.customRules || '', inviteOnly: g.inviteOnly || false,
      commentsEnabled: g.commentsEnabled !== false
    });
    setEditModal({ open: true, giveaway: g });
  };

  const handleEdit = async () => {
    setActionLoading(true);
    try {
      const result = await editGiveaway(editModal.giveaway.id, form, adminToken);
      if (result.success) {
        showResult('Updated!', result.message);
        setEditModal({ open: false, giveaway: null });
        resetForm();
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to update giveaway.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ DELETE ═══════
  const handleDelete = async () => {
    setActionLoading(true);
    try {
      const result = await deleteGiveaway(deleteModal.giveaway.id, adminToken);
      if (result.success) {
        showResult('Deleted!', result.message);
        setDeleteModal({ open: false, giveaway: null });
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to delete giveaway.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ PUBLISH / CLOSE ═══════
  const handlePublish = async (g) => {
    setActionLoading(true);
    const newStatus = g.status === 'active' ? 'draft' : 'active';
    try {
      const result = await publishGiveaway(g.id, newStatus, adminToken);
      if (result.success) {
        showResult(newStatus === 'active' ? 'Published!' : 'Unpublished', result.message);
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to update status.'); }
    finally { setActionLoading(false); }
  };

  const handleClose = async (g) => {
    setActionLoading(true);
    try {
      const result = await closeGiveaway(g.id, adminToken);
      if (result.success) {
        showResult('Closed!', result.message);
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to close giveaway.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ DRAW ═══════
  const handleDraw = async () => {
    setActionLoading(true);
    try {
      const result = await drawWinners(drawModal.giveaway.id, adminToken);
      if (result.success) {
        showResult('Winners Drawn!', result.message);
        setDrawModal({ open: false, giveaway: null });
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to draw winners.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ REROLL ═══════
  const handleReroll = async () => {
    if (!rerollReason.trim()) {
      showResult('Reason Required', 'Dark demands a reason for rerolling!');
      return;
    }
    setActionLoading(true);
    try {
      const result = await rerollWinners(rerollModal.giveaway.id, { reason: rerollReason }, adminToken);
      if (result.success) {
        showResult('Rerolled!', result.message);
        setRerollModal({ open: false, giveaway: null });
        setRerollReason('');
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to reroll.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ SELECT WINNER ═══════
  const handleSelectWinner = async () => {
    if (!manualWinner.tornName || !manualWinner.tornId) {
      showResult('Missing Info', 'Dark needs both name and ID.');
      return;
    }
    setActionLoading(true);
    try {
      const result = await selectWinner(selectWinnerModal.giveaway.id, manualWinner, adminToken);
      if (result.success) {
        showResult('Winner Selected!', result.message);
        setSelectWinnerModal({ open: false, giveaway: null });
        setManualWinner({ tornName: '', tornId: '' });
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to select winner.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ TOKENS ═══════
  const openTokens = async (g) => {
    setTokenModal({ open: true, giveaway: g, tokens: [], loading: true });
    try {
      const result = await getTokens(g.id, adminToken);
      if (result.success) {
        setTokenModal(prev => ({ ...prev, tokens: result.tokens, loading: false }));
      }
    } catch {
      setTokenModal(prev => ({ ...prev, loading: false }));
    }
  };

  const handleGenerateTokens = async () => {
    setActionLoading(true);
    try {
      const result = await generateTokens(tokenModal.giveaway.id, tokenCount, adminToken);
      if (result.success) {
        showResult('Tokens Generated!', `${result.tokens.length} tokens created.`);
        await openTokens(tokenModal.giveaway);
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to generate tokens.'); }
    finally { setActionLoading(false); }
  };

  // ═══════ KILL SWITCH ═══════
  const handleToggleSite = async () => {
    setActionLoading(true);
    try {
      const result = await toggleSite(!siteOpen, closureMessage, adminToken);
      if (result.success) {
        setSiteOpen(!siteOpen);
        showResult(
          result.siteOpen ? 'Site Opened' : 'Site Closed',
          result.message
        );
        setKillSwitchModal(false);
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to toggle site.'); }
    finally { setActionLoading(false); }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showResult('Copied!', 'Token copied to clipboard.');
  };

  // ═══════ CLEAR PUBLIC LOGS ═══════
  const handleClearPublicLogs = async () => {
    setActionLoading(true);
    try {
      const result = await clearPublicLogs(adminToken);
      if (result.success) {
        showResult('Logs Cleared', result.message);
        await loadData();
      } else {
        showResult('Error', result.message);
      }
    } catch { showResult('Error', 'Failed to clear public logs.'); }
    finally { setActionLoading(false); }
  };

  if (loading) return <Loader text="Dark is loading the admin panel..." fullscreen />;

  const statusConfig = {
    active: { label: 'Active', dot: 'dot-active' },
    closed: { label: 'Closed', dot: 'dot-closed' },
    draft: { label: 'Draft', dot: 'dot-draft' }
  };

  // ═══════ GIVEAWAY FORM ═══════
  const renderForm = () => (
    <div className="admin-form">
      <div className="form-group">
        <label>Giveaway Name *</label>
        <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Dark's Fortune Drop" />
      </div>
      <div className="form-group">
        <label>Description</label>
        <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What is this giveaway about?" rows={3} />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Prize *</label>
          <input value={form.prize} onChange={e => setForm({ ...form, prize: e.target.value })} placeholder="e.g. 10M in-game cash" />
        </div>
        <div className="form-group">
          <label>Prize Image URL</label>
          <input value={form.prizeImage} onChange={e => setForm({ ...form, prizeImage: e.target.value })} placeholder="https://..." />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Duration (hours)</label>
          <input type="number" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} placeholder="24" min="0" />
        </div>
        <div className="form-group">
          <label># Winners</label>
          <input type="number" value={form.numberOfWinners} onChange={e => setForm({ ...form, numberOfWinners: parseInt(e.target.value) || 1 })} min="1" />
        </div>
        <div className="form-group">
          <label>Entries/Person</label>
          <input type="number" value={form.entriesPerPerson} onChange={e => setForm({ ...form, entriesPerPerson: parseInt(e.target.value) || 1 })} min="1" />
        </div>
      </div>
      <div className="form-group">
        <label>Eligibility Criteria</label>
        <input value={form.eligibility} onChange={e => setForm({ ...form, eligibility: e.target.value })} placeholder="e.g. Must be level 15+" />
      </div>
      <div className="form-group">
        <label>Custom Rules</label>
        <textarea value={form.customRules} onChange={e => setForm({ ...form, customRules: e.target.value })} placeholder="Any additional rules..." rows={2} />
      </div>
      <div className="form-row form-toggles">
        <label className="toggle-label">
          <input type="checkbox" checked={form.inviteOnly} onChange={e => setForm({ ...form, inviteOnly: e.target.checked })} />
          <span>Invite Only</span>
        </label>
        <label className="toggle-label">
          <input type="checkbox" checked={form.commentsEnabled} onChange={e => setForm({ ...form, commentsEnabled: e.target.checked })} />
          <span>Comments Enabled</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <h1><img src={skull} alt="Dark" className="admin-skull" /> Dark's Control Room</h1>
        <div className="admin-header-actions">
          <span className={`site-status ${siteOpen ? 'status-open' : 'status-closed'}`}>
            {siteOpen ? <><CircleDot size={14} /> Site Open</> : <><CircleX size={14} /> Site Closed</>}
          </span>
          <button className="btn-danger btn-sm" onClick={() => setKillSwitchModal(true)}>
            {siteOpen ? <><PowerOff size={14} /> Kill Switch</> : <><Power size={14} /> Open Site</>}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        <button className={`tab ${activeTab === 'giveaways' ? 'active' : ''}`} onClick={() => setActiveTab('giveaways')}>
          <Gift size={16} /> Giveaways ({giveaways.length})
        </button>
        <button className={`tab ${activeTab === 'logs' ? 'active' : ''}`} onClick={() => setActiveTab('logs')}>
          <ClipboardList size={16} /> Admin Logs ({auditLogs.length})
        </button>
      </div>

      {/* Giveaways Tab */}
      {activeTab === 'giveaways' && (
        <div className="admin-content">
          <div className="content-header">
            <h2>Manage Giveaways</h2>
            <button className="btn-primary" onClick={() => { resetForm(); setCreateModal(true); }}>
              <Plus size={16} /> Create Giveaway
            </button>
          </div>

          {giveaways.length === 0 ? (
            <div className="empty-state">
              <Gift size={40} />
              <p>No giveaways yet. Create your first one!</p>
            </div>
          ) : (
            <div className="admin-giveaway-list">
              {giveaways.map(g => {
                const cfg = statusConfig[g.status] || statusConfig.draft;
                return (
                  <div key={g.id} className="admin-giveaway-item">
                    <div className="admin-g-info">
                      <div className="admin-g-header">
                        <span className={`status-badge status-${g.status}`}>
                          <span className={`status-dot ${cfg.dot}`}></span>
                          {cfg.label}
                        </span>
                        <h3>{g.name}</h3>
                      </div>
                      <div className="admin-g-meta">
                        <span><Gift size={12} /> {g.prize}</span>
                        <span><Users size={12} /> {g.entryCount || 0} entries</span>
                        <span><Star size={12} /> {g.numberOfWinners || 1} winner(s)</span>
                        {g.inviteOnly && <span><Lock size={12} /> Invite Only</span>}
                      </div>
                      {g.winners && g.winners.length > 0 && (
                        <div className="admin-g-winners">
                          <Trophy size={14} /> {g.winners.map(w => `${w.tornName} [${w.tornId}]`).join(', ')}
                        </div>
                      )}
                    </div>
                    <div className="admin-g-actions">
                      {g.status === 'draft' && (
                        <button className="btn-success btn-xs" onClick={() => handlePublish(g)}>
                          <Megaphone size={12} /> Publish
                        </button>
                      )}
                      {g.status === 'active' && (
                        <>
                          <button className="btn-warning btn-xs" onClick={() => handlePublish(g)}>
                            <EyeOff size={12} /> Unpublish
                          </button>
                          <button className="btn-danger btn-xs" onClick={() => handleClose(g)}>
                            <XCircle size={12} /> Close
                          </button>
                        </>
                      )}
                      {g.status === 'active' && (
                        <button className="btn-accent btn-xs" onClick={() => setDrawModal({ open: true, giveaway: g })}>
                          <Dices size={12} /> Draw
                        </button>
                      )}
                      {g.winners?.length > 0 && (
                        <button className="btn-ghost btn-xs" onClick={() => setRerollModal({ open: true, giveaway: g })}>
                          <RefreshCw size={12} /> Reroll
                        </button>
                      )}
                      {g.status !== 'draft' && (
                        <button className="btn-ghost btn-xs" onClick={() => setSelectWinnerModal({ open: true, giveaway: g })}>
                          <Crown size={12} /> Pick
                        </button>
                      )}
                      <button className="btn-ghost btn-xs" onClick={() => openTokens(g)}>
                        <Ticket size={12} /> Tokens
                      </button>
                      <button className="btn-ghost btn-xs" onClick={() => openEdit(g)}>
                        <Pencil size={12} /> Edit
                      </button>
                      <button className="btn-danger btn-xs" onClick={() => setDeleteModal({ open: true, giveaway: g })}>
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Audit Logs Tab */}
      {activeTab === 'logs' && (
        <div className="admin-content">
          <div className="content-header">
            <h2>Admin Audit Logs</h2>
            <div className="content-header-actions">
              <button className="btn-danger btn-sm" onClick={handleClearPublicLogs} disabled={actionLoading}>
                <Eraser size={14} /> Clear Public Logs
              </button>
              <button className="btn-ghost btn-sm" onClick={loadData}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>
          <div className="admin-logs-list">
            {auditLogs.length === 0 ? (
              <div className="empty-state">
                <ClipboardList size={40} />
                <p>No admin logs yet.</p>
              </div>
            ) : (
              auditLogs.map(log => <AuditLogCard key={log.id} log={log} />)
            )}
          </div>
        </div>
      )}

      {/* ═══════ MODALS ═══════ */}

      {/* Create Modal */}
      <Modal isOpen={createModal} onClose={() => setCreateModal(false)} title="Create Giveaway" size="large"
        footer={<>
          <button className="btn-ghost" onClick={() => setCreateModal(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleCreate} disabled={actionLoading}>{actionLoading ? 'Creating...' : 'Create'}</button>
        </>}>
        {renderForm()}
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editModal.open} onClose={() => setEditModal({ open: false, giveaway: null })} title="Edit Giveaway" size="large"
        footer={<>
          <button className="btn-ghost" onClick={() => setEditModal({ open: false, giveaway: null })}>Cancel</button>
          <button className="btn-primary" onClick={handleEdit} disabled={actionLoading}>{actionLoading ? 'Saving...' : 'Save'}</button>
        </>}>
        {renderForm()}
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={deleteModal.open} onClose={() => setDeleteModal({ open: false, giveaway: null })} title="Delete Giveaway" size="small"
        footer={<>
          <button className="btn-ghost" onClick={() => setDeleteModal({ open: false, giveaway: null })}>Cancel</button>
          <button className="btn-danger" onClick={handleDelete} disabled={actionLoading}>{actionLoading ? 'Deleting...' : 'Delete Forever'}</button>
        </>}>
        <p>Are you sure Dark should destroy <strong>"{deleteModal.giveaway?.name}"</strong>? This cannot be undone.</p>
      </Modal>

      {/* Draw Modal */}
      <Modal isOpen={drawModal.open} onClose={() => setDrawModal({ open: false, giveaway: null })} title="Draw Winners" size="small"
        footer={<>
          <button className="btn-ghost" onClick={() => setDrawModal({ open: false, giveaway: null })}>Cancel</button>
          <button className="btn-primary" onClick={handleDraw} disabled={actionLoading}>{actionLoading ? 'Drawing...' : 'Draw Winners!'}</button>
        </>}>
        <p>Dark will randomly select <strong>{drawModal.giveaway?.numberOfWinners || 1}</strong> winner(s) from <strong>{drawModal.giveaway?.entryCount || 0}</strong> entries for <strong>"{drawModal.giveaway?.name}"</strong>.</p>
      </Modal>

      {/* Reroll Modal */}
      <Modal isOpen={rerollModal.open} onClose={() => { setRerollModal({ open: false, giveaway: null }); setRerollReason(''); }} title="Reroll Winners" size="medium"
        footer={<>
          <button className="btn-ghost" onClick={() => { setRerollModal({ open: false, giveaway: null }); setRerollReason(''); }}>Cancel</button>
          <button className="btn-primary" onClick={handleReroll} disabled={actionLoading || !rerollReason.trim()}>{actionLoading ? 'Rerolling...' : 'Reroll'}</button>
        </>}>
        <p>Rerolling winners for <strong>"{rerollModal.giveaway?.name}"</strong>.</p>
        <p className="text-warning">The reason will be published publicly.</p>
        <div className="form-group">
          <label>Reason (required)</label>
          <textarea value={rerollReason} onChange={e => setRerollReason(e.target.value)} placeholder="Why are winners being rerolled?" rows={3} />
        </div>
      </Modal>

      {/* Select Winner Modal */}
      <Modal isOpen={selectWinnerModal.open} onClose={() => setSelectWinnerModal({ open: false, giveaway: null })} title="Manual Winner Selection" size="medium"
        footer={<>
          <button className="btn-ghost" onClick={() => setSelectWinnerModal({ open: false, giveaway: null })}>Cancel</button>
          <button className="btn-primary" onClick={handleSelectWinner} disabled={actionLoading}>{actionLoading ? 'Selecting...' : 'Select Winner'}</button>
        </>}>
        <p>Manually select a winner for <strong>"{selectWinnerModal.giveaway?.name}"</strong>.</p>
        <div className="form-group">
          <label>Torn Name</label>
          <input value={manualWinner.tornName} onChange={e => setManualWinner({ ...manualWinner, tornName: e.target.value })} placeholder="Winner's Torn name" />
        </div>
        <div className="form-group">
          <label>Torn ID</label>
          <input value={manualWinner.tornId} onChange={e => setManualWinner({ ...manualWinner, tornId: e.target.value })} placeholder="Winner's Torn ID" />
        </div>
      </Modal>

      {/* Token Modal */}
      <Modal isOpen={tokenModal.open} onClose={() => setTokenModal({ open: false, giveaway: null, tokens: [], loading: false })} title="Invite Tokens" size="large"
        footer={<button className="btn-ghost" onClick={() => setTokenModal({ open: false, giveaway: null, tokens: [], loading: false })}>Close</button>}>
        <div className="token-generate">
          <div className="form-row">
            <div className="form-group">
              <label>Number of tokens</label>
              <input type="number" value={tokenCount} onChange={e => setTokenCount(parseInt(e.target.value) || 1)} min="1" max="50" />
            </div>
            <button className="btn-primary" onClick={handleGenerateTokens} disabled={actionLoading}>
              {actionLoading ? 'Generating...' : 'Generate'}
            </button>
          </div>
        </div>
        {tokenModal.loading ? (
          <Loader text="Loading tokens..." />
        ) : (
          <div className="token-list">
            {tokenModal.tokens.length === 0 ? (
              <p className="text-muted">No tokens generated yet.</p>
            ) : (
              tokenModal.tokens.map((t, i) => (
                <div key={t.id || i} className={`token-item ${t.redeemed ? 'token-redeemed' : ''}`}>
                  <div className="token-info">
                    <code className="token-value">{t.token}</code>
                    <div className="token-meta">
                      {t.redeemed ? (
                        <span className="token-status redeemed">Redeemed by {t.redeemedBy}</span>
                      ) : (
                        <span className="token-status available">Available</span>
                      )}
                      <span>Opened: {t.openedCount || 0}x</span>
                    </div>
                  </div>
                  {!t.redeemed && (
                    <button className="btn-ghost btn-xs" onClick={() => copyToClipboard(t.token)}>
                      <Copy size={12} /> Copy
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      {/* Kill Switch Modal */}
      <Modal isOpen={killSwitchModal} onClose={() => setKillSwitchModal(false)} title={siteOpen ? 'Close the Gates' : 'Open the Gates'} size="medium"
        footer={<>
          <button className="btn-ghost" onClick={() => setKillSwitchModal(false)}>Cancel</button>
          <button className={siteOpen ? 'btn-danger' : 'btn-success'} onClick={handleToggleSite} disabled={actionLoading}>
            {actionLoading ? 'Processing...' : siteOpen ? 'Close Site' : 'Open Site'}
          </button>
        </>}>
        {siteOpen ? (
          <>
            <p>Dark will close the gates. All public routes will show the closure message.</p>
            <div className="form-group">
              <label>Closure Message</label>
              <textarea value={closureMessage} onChange={e => setClosureMessage(e.target.value)} placeholder="Dark has closed the gates..." rows={2} />
            </div>
          </>
        ) : (
          <p>Dark will open the gates and let participants back in.</p>
        )}
      </Modal>

      {/* Info Modal */}
      <Modal isOpen={modalInfo.open} onClose={() => setModalInfo({ ...modalInfo, open: false })} title={modalInfo.title} size="small">
        <p style={{ whiteSpace: 'pre-wrap' }}>{modalInfo.message}</p>
      </Modal>
    </div>
  );
}
