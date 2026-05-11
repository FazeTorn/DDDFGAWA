import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { getGiveaway, enterGiveaway, getEntries, validateToken } from '../services/giveawayService';
import CommentSection from '../components/CommentSection';
import InviteStatusBanner from '../components/InviteStatusBanner';
import Modal from '../components/ui/Modal';
import Loader from '../components/ui/Loader';
import { Gift, Users, Star, Lock, Trophy, CheckCircle, ClipboardList, ScrollText, Inbox, Clock } from 'lucide-react';
import { useSkull } from '../hooks/useSkull';
import './GiveawayView.css';

export default function GiveawayView() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('token');
  const navigate = useNavigate();
  const skull = useSkull();
  const { user, isLoggedIn } = useUser();

  const [giveaway, setGiveaway] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [entering, setEntering] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [tokenStatus, setTokenStatus] = useState(inviteToken ? 'checking' : null);
  const [modalInfo, setModalInfo] = useState({ open: false, title: '', message: '', type: 'info' });

  useEffect(() => {
    loadGiveaway();
  }, [id]);

  useEffect(() => {
    if (inviteToken && id) {
      checkToken();
    }
  }, [inviteToken, id]);

  useEffect(() => {
    if (user && entries.length > 0) {
      const entered = entries.some(e => e.tornId === user.tornId);
      setHasEntered(entered);
    }
  }, [entries, user]);

  const loadGiveaway = async () => {
    try {
      const [giveawayResult, entriesResult] = await Promise.all([
        getGiveaway(id),
        getEntries(id)
      ]);

      if (giveawayResult.success) {
        setGiveaway(giveawayResult.giveaway);
      } else {
        setModalInfo({
          open: true,
          title: 'Not Found',
          message: giveawayResult.message || 'This giveaway does not exist.',
          type: 'error'
        });
      }

      if (entriesResult.success) {
        setEntries(entriesResult.entries);
      }
    } catch (err) {
      setModalInfo({
        open: true,
        title: 'Error',
        message: 'Dark could not load the giveaway.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const checkToken = async () => {
    try {
      const result = await validateToken(id, inviteToken);
      if (result.success) {
        setTokenStatus(result.valid ? 'valid' : 'redeemed');
      } else {
        setTokenStatus('invalid');
      }
    } catch {
      setTokenStatus('invalid');
    }
  };

  const handleEnter = async () => {
    if (!isLoggedIn) {
      navigate('/login', { state: { from: `/giveaway/${id}${inviteToken ? `?token=${inviteToken}` : ''}` } });
      return;
    }

    setEntering(true);
    try {
      const result = await enterGiveaway(id, {
        tornName: user.tornName,
        tornId: user.tornId,
        token: inviteToken || undefined
      });

      if (result.success) {
        setModalInfo({
          open: true,
          title: 'Entry Accepted!',
          message: result.message,
          type: 'success'
        });
        setHasEntered(true);
        await loadGiveaway();
      } else {
        setModalInfo({
          open: true,
          title: 'Entry Failed',
          message: result.message,
          type: 'error'
        });
      }
    } catch (err) {
      setModalInfo({
        open: true,
        title: 'Error',
        message: 'Dark could not process your entry.',
        type: 'error'
      });
    } finally {
      setEntering(false);
    }
  };

  const getTimeRemaining = () => {
    if (!giveaway?.endsAt) return null;
    const diff = new Date(giveaway.endsAt) - new Date();
    if (diff <= 0) return 'Ended';
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (d > 0) return `${d}d ${h}h ${m}m remaining`;
    if (h > 0) return `${h}h ${m}m remaining`;
    return `${m}m remaining`;
  };

  if (loading) return <Loader text="Dark is summoning the giveaway..." fullscreen />;

  if (!giveaway) {
    return (
      <div className="giveaway-not-found">
        <img src={skull} alt="Dark" className="not-found-icon" />
        <h2>Giveaway Not Found</h2>
        <p>Dark couldn't find this giveaway. It may have been removed.</p>
        <button className="btn-primary" onClick={() => navigate('/')}>Back to Home</button>
      </div>
    );
  }

  const statusConfig = {
    active: { label: 'Active', dot: 'dot-active' },
    closed: { label: 'Closed', dot: 'dot-closed' },
    draft: { label: 'Draft', dot: 'dot-draft' }
  };
  const cfg = statusConfig[giveaway.status] || statusConfig.draft;

  return (
    <div className="giveaway-view">
      <div className="giveaway-view-container">
        {/* Header */}
        <div className="giveaway-view-header">
          <div className="giveaway-view-status">
            <span className={`status-badge status-${giveaway.status}`}>
              <span className={`status-dot ${cfg.dot}`}></span>
              {cfg.label}
            </span>
            {getTimeRemaining() && (!giveaway.winners || giveaway.winners.length === 0) && (
              <span className="time-remaining">
                <Clock size={14} />
                {getTimeRemaining()}
              </span>
            )}
          </div>
          <h1 className="giveaway-view-title">{giveaway.name}</h1>
          {giveaway.description && (
            <p className="giveaway-view-desc">{giveaway.description}</p>
          )}
        </div>

        {/* Invite Banner */}
        <InviteStatusBanner status={tokenStatus} />

        {/* Prize */}
        <div className="giveaway-prize-section">
          {giveaway.prizeImage && (
            <div className="prize-image-wrapper">
              <img src={giveaway.prizeImage} alt={giveaway.prize} className="prize-image" />
            </div>
          )}
          <div className="prize-details">
            <h3 className="prize-label"><Gift size={16} /> Prize</h3>
            <p className="prize-value">{giveaway.prize}</p>
            <div className="prize-meta">
              <span><Users size={14} /> {giveaway.entryCount || 0} entries</span>
              <span><Star size={14} /> {giveaway.numberOfWinners || 1} winner{(giveaway.numberOfWinners || 1) > 1 ? 's' : ''}</span>
              {giveaway.inviteOnly && <span><Lock size={14} /> Invite Only</span>}
            </div>
          </div>
        </div>

        {/* Entry Section */}
        {giveaway.status === 'active' && (
          <div className="entry-section">
            {hasEntered ? (
              <div className="entry-confirmed">
                <CheckCircle size={22} />
                <p>You've entered this giveaway! Dark has noted your name.</p>
              </div>
            ) : (
              <>
                {!isLoggedIn && (
                  <p className="entry-login-notice">You need to login before entering.</p>
                )}
                {giveaway.inviteOnly && tokenStatus !== 'valid' && isLoggedIn ? (
                  <p className="entry-invite-notice">This giveaway requires a valid invite token.</p>
                ) : (
                  <button
                    className="btn-primary btn-lg btn-enter"
                    onClick={handleEnter}
                    disabled={entering || (giveaway.inviteOnly && tokenStatus !== 'valid')}
                  >
                    <img src={skull} alt="" className="btn-skull-icon" />
                    {entering ? 'Entering...' : isLoggedIn ? 'Enter Giveaway' : 'Login & Enter'}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* Winners */}
        {giveaway.winners && giveaway.winners.length > 0 && (
          <div className="winners-section">
            <h3><Trophy size={18} /> Winner{giveaway.winners.length > 1 ? 's' : ''}</h3>
            <div className="winners-list">
              {giveaway.winners.map((w, i) => (
                <div key={i} className="winner-item">
                  <span className="winner-rank">#{i + 1}</span>
                  <span className="winner-name">{w.tornName}</span>
                  <span className="winner-id">[{w.tornId}]</span>
                  {w.manual && <span className="winner-tag manual">Manual</span>}
                  {w.rerolled && <span className="winner-tag rerolled">Rerolled</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Rules */}
        {(giveaway.eligibility || giveaway.customRules) && (
          <div className="rules-section">
            {giveaway.eligibility && (
              <div className="rule-group">
                <h4><ClipboardList size={16} /> Eligibility</h4>
                <p>{giveaway.eligibility}</p>
              </div>
            )}
            {giveaway.customRules && (
              <div className="rule-group">
                <h4><ScrollText size={16} /> Rules</h4>
                <p>{giveaway.customRules}</p>
              </div>
            )}
          </div>
        )}

        {/* Entries List */}
        {entries.length > 0 && (
          <div className="entries-section">
            <h3><Inbox size={18} /> Entries ({entries.length})</h3>
            <div className="entries-list">
              {entries.map((entry, i) => (
                <div key={entry.id || i} className="entry-item">
                  <span className="entry-num">#{i + 1}</span>
                  <span className="entry-name">{entry.tornName}</span>
                  <span className="entry-id">[{entry.tornId}]</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        <CommentSection
          giveawayId={id}
          commentsEnabled={giveaway.commentsEnabled !== false}
        />
      </div>

      <Modal
        isOpen={modalInfo.open}
        onClose={() => setModalInfo({ ...modalInfo, open: false })}
        title={modalInfo.title}
        size="small"
      >
        <p>{modalInfo.message}</p>
      </Modal>
    </div>
  );
}
