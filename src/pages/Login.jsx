import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { useSkull } from '../hooks/useSkull';
import Modal from '../components/ui/Modal';
import './Login.css';

export default function Login() {
  const [tornName, setTornName] = useState('');
  const [tornId, setTornId] = useState('');
  const [modalInfo, setModalInfo] = useState({ open: false, title: '', message: '' });
  const { login } = useUser();
  const skull = useSkull();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from || '/';

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!tornName.trim()) {
      setModalInfo({ open: true, title: 'Missing Info', message: 'Dark needs your Torn name!' });
      return;
    }

    if (!tornId.trim()) {
      setModalInfo({ open: true, title: 'Missing Info', message: 'Dark needs your Torn ID!' });
      return;
    }

    if (!/^\d+$/.test(tornId.trim())) {
      setModalInfo({ open: true, title: 'Invalid ID', message: 'Torn ID should be a number!' });
      return;
    }

    login(tornName.trim(), tornId.trim());
    navigate(from, { replace: true });
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-reaper"><img src={skull} alt="Dark" className="login-skull" /></div>
          <h1 className="login-title">Enter Dark's Domain</h1>
          <p className="login-subtitle">Identify yourself to join the giveaways</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="tornName">Torn Name</label>
            <input
              id="tornName"
              type="text"
              value={tornName}
              onChange={e => setTornName(e.target.value)}
              placeholder="Your in-game name"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="tornId">Torn ID</label>
            <input
              id="tornId"
              type="text"
              value={tornId}
              onChange={e => setTornId(e.target.value)}
              placeholder="Your numeric Torn ID"
            />
          </div>

          <button type="submit" className="btn-primary btn-full">
            Enter Dark's Realm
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
