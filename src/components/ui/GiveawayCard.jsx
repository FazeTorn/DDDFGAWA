import { Link } from 'react-router-dom';
import { Gift, Users, Star, Trophy, Clock } from 'lucide-react';
import './GiveawayCard.css';

export default function GiveawayCard({ giveaway }) {
  const { id, name, prize, status, entryCount, endsAt, prizeImage, numberOfWinners, winners } = giveaway;

  const getTimeRemaining = () => {
    if (!endsAt) return null;
    const now = new Date();
    const end = new Date(endsAt);
    const diff = end - now;

    if (diff <= 0) return 'Ended';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h ${mins}m remaining`;
    return `${mins}m remaining`;
  };

  const statusConfig = {
    active: { label: 'Active', dot: 'dot-active' },
    closed: { label: 'Closed', dot: 'dot-closed' },
    draft: { label: 'Draft', dot: 'dot-draft' }
  };

  const cfg = statusConfig[status] || statusConfig.draft;

  return (
    <Link to={`/giveaway/${id}`} className="giveaway-card">
      {prizeImage && (
        <div className="giveaway-card-image">
          <img src={prizeImage} alt={prize} />
        </div>
      )}
      <div className="giveaway-card-content">
        <div className="giveaway-card-header">
          <span className={`giveaway-status status-${status}`}>
            <span className={`status-dot ${cfg.dot}`}></span>
            {cfg.label}
          </span>
          {endsAt && status === 'active' && (!giveaway.winners || giveaway.winners.length === 0) && (
            <span className="giveaway-timer">
              <Clock size={12} />
              {getTimeRemaining()}
            </span>
          )}
        </div>

        <h3 className="giveaway-card-title">{name}</h3>

        <div className="giveaway-card-prize">
          <Gift size={16} />
          <span>{prize}</span>
        </div>

        <div className="giveaway-card-meta">
          <span className="meta-item">
            <Users size={14} />
            {entryCount || 0} entries
          </span>
          <span className="meta-item">
            <Star size={14} />
            {numberOfWinners || 1} winner{(numberOfWinners || 1) > 1 ? 's' : ''}
          </span>
        </div>

        {winners && winners.length > 0 && (
          <div className="giveaway-card-winners">
            <span className="winner-badge">
              <Trophy size={14} />
              {winners.map(w => w.tornName).join(', ')}
            </span>
          </div>
        )}
      </div>

      <div className="giveaway-card-glow"></div>
    </Link>
  );
}
