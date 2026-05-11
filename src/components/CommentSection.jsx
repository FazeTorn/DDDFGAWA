import { useState, useEffect, useRef } from 'react';
import { useUser } from '../context/UserContext';
import { getComments, postComment } from '../services/giveawayService';
import { MessageSquare, Send, MessageSquareOff } from 'lucide-react';
import Modal from './ui/Modal';
import './CommentSection.css';

export default function CommentSection({ giveawayId, commentsEnabled }) {
  const { user, isLoggedIn } = useUser();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [modalInfo, setModalInfo] = useState({ open: false, title: '', message: '' });
  const commentsEndRef = useRef(null);

  useEffect(() => {
    loadComments();
    const interval = setInterval(loadComments, 10000);
    return () => clearInterval(interval);
  }, [giveawayId]);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const loadComments = async () => {
    try {
      const result = await getComments(giveawayId);
      if (result.success) {
        setComments(result.comments);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending || cooldown > 0) return;

    setSending(true);
    try {
      const result = await postComment(giveawayId, {
        tornName: user.tornName,
        tornId: user.tornId,
        text: text.trim()
      });

      if (result.success) {
        setText('');
        setCooldown(20);
        await loadComments();
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      } else {
        setModalInfo({
          open: true,
          title: 'Comment Failed',
          message: result.message
        });
      }
    } catch (err) {
      setModalInfo({
        open: true,
        title: 'Error',
        message: 'Dark could not post your comment.'
      });
    } finally {
      setSending(false);
    }
  };

  if (!commentsEnabled) {
    return (
      <div className="comments-disabled">
        <MessageSquareOff size={18} />
        <p>Dark has disabled comments for this giveaway.</p>
      </div>
    );
  }

  const formatTime = (ts) => {
    const date = new Date(ts);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }) + ' · ' + date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="comment-section">
      <h3 className="comment-title">
        <MessageSquare size={18} />
        Comments ({comments.length})
      </h3>

      <div className="comments-list">
        {loading ? (
          <p className="comments-loading">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="comments-empty">No comments yet. Be the first to speak!</p>
        ) : (
          comments.map(comment => (
            <div key={comment.id} className="comment">
              <div className="comment-header">
                <span className="comment-author">{comment.tornName}</span>
                <span className="comment-id">[{comment.tornId}]</span>
                <span className="comment-time">{formatTime(comment.createdAt)}</span>
              </div>
              <p className="comment-text">{comment.text}</p>
            </div>
          ))
        )}
        <div ref={commentsEndRef} />
      </div>

      {isLoggedIn ? (
        <form className="comment-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Say something..."
            maxLength={500}
            disabled={sending || cooldown > 0}
            className="comment-input"
          />
          <button
            type="submit"
            className="btn-primary btn-sm"
            disabled={!text.trim() || sending || cooldown > 0}
          >
            {cooldown > 0 ? `${cooldown}s` : sending ? '...' : <Send size={14} />}
          </button>
        </form>
      ) : (
        <p className="comment-login-prompt">
          <a href="/login">Login</a> to leave a comment.
        </p>
      )}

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
