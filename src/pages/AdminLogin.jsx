import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { adminLogin } from '../services/authService';
import { KeyRound } from 'lucide-react';
import Modal from '../components/ui/Modal';
import Loader from '../components/ui/Loader';
import './AdminLogin.css';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalInfo, setModalInfo] = useState({ open: false, title: '', message: '' });
  const { adminLogin: setAdminToken } = useUser();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      setModalInfo({
        open: true,
        title: 'Missing Credentials',
        message: 'Dark requires both username and password.'
      });
      return;
    }

    setLoading(true);
    try {
      const result = await adminLogin(username, password);

      if (result.success) {
        setAdminToken(result.token);
        navigate('/admin/panel', { replace: true });
      } else {
        setModalInfo({
          open: true,
          title: 'Access Denied',
          message: result.message || 'Invalid credentials.'
        });
      }
    } catch (err) {
      setModalInfo({
        open: true,
        title: 'Error',
        message: 'Dark could not reach the server.'
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader text="Dark is verifying your identity..." fullscreen />;

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-reaper"><KeyRound size={48} /></div>
          <h1>Dark's Inner Sanctum</h1>
          <p>Admin access only</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="adminUsername">Username</label>
            <input
              id="adminUsername"
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Admin username"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="adminPassword">Password</label>
            <input
              id="adminPassword"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Admin password"
            />
          </div>

          <button type="submit" className="btn-primary btn-full" disabled={loading}>
            Authenticate
          </button>
        </form>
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
