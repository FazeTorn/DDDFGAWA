import { useSkull } from '../../hooks/useSkull';
import './Loader.css';

export default function Loader({ text = "Dark is thinking...", fullscreen = false }) {
  const skull = useSkull();
  return (
    <div className={`loader-container ${fullscreen ? 'loader-fullscreen' : ''}`}>
      <img src={skull} alt="Dark" className="loader-skull" />
      <p className="loader-text">{text}</p>
      <div className="loader-dots">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
}
