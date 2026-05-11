import { CheckCircle, Lock, Clock, XCircle, Loader2 } from 'lucide-react';
import './InviteStatusBanner.css';

export default function InviteStatusBanner({ status }) {
  if (!status) return null;

  const banners = {
    checking: {
      Icon: Loader2,
      text: 'Dark is checking your invite token...',
      className: 'banner-checking'
    },
    valid: {
      Icon: CheckCircle,
      text: 'Dark has verified your invite! You may enter.',
      className: 'banner-valid'
    },
    redeemed: {
      Icon: Lock,
      text: 'This invite token has already been used.',
      className: 'banner-redeemed'
    },
    expired: {
      Icon: Clock,
      text: 'This invite token has expired.',
      className: 'banner-expired'
    },
    invalid: {
      Icon: XCircle,
      text: 'Dark says: This invite token is invalid.',
      className: 'banner-invalid'
    }
  };

  const banner = banners[status];
  if (!banner) return null;

  const { Icon } = banner;

  return (
    <div className={`invite-banner ${banner.className}`}>
      <span className="banner-icon">
        <Icon size={18} className={status === 'checking' ? 'spin' : ''} />
      </span>
      <span className="banner-text">{banner.text}</span>
    </div>
  );
}
