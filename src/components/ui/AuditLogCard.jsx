import {
  Inbox, Megaphone, Lock, PartyPopper, RefreshCw, Crown,
  KeyRound, AlertTriangle, Sparkles, Pencil, Trash2, Ticket,
  CircleDot, CircleX, ClipboardList
} from 'lucide-react';
import './AuditLogCard.css';

const typeIcons = {
  ENTRY_SUBMITTED: Inbox,
  GIVEAWAY_PUBLISHED: Megaphone,
  GIVEAWAY_CLOSED: Lock,
  WINNER_DRAWN: PartyPopper,
  WINNER_REROLLED: RefreshCw,
  WINNER_SELECTED_MANUALLY: Crown,
  ADMIN_LOGIN_SUCCESS: KeyRound,
  ADMIN_LOGIN_FAILED: AlertTriangle,
  GIVEAWAY_CREATED: Sparkles,
  GIVEAWAY_EDITED: Pencil,
  GIVEAWAY_DELETED: Trash2,
  TOKENS_GENERATED: Ticket,
  SITE_OPENED: CircleDot,
  SITE_CLOSED: CircleX,
  GIVEAWAY_UNPUBLISHED: Lock
};

export default function AuditLogCard({ log }) {
  const { type, details, timestamp, giveawayName } = log;
  const IconComponent = typeIcons[type] || ClipboardList;

  const formatTime = (ts) => {
    const date = new Date(ts);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`audit-log-card audit-type-${type.toLowerCase()}`}>
      <div className="audit-icon">
        <IconComponent size={18} />
      </div>
      <div className="audit-content">
        <p className="audit-details">{details}</p>
        <div className="audit-meta">
          <span className="audit-time">{formatTime(timestamp)}</span>
          {giveawayName && <span className="audit-giveaway">{giveawayName}</span>}
        </div>
      </div>
    </div>
  );
}
