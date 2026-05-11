import { useState, useEffect } from 'react';
import { getGiveaways } from '../services/giveawayService';
import GiveawayCard from '../components/ui/GiveawayCard';
import Loader from '../components/ui/Loader';
import { Gift, Moon } from 'lucide-react';
import { useSkull } from '../hooks/useSkull';
import './Home.css';

export default function Home() {
  const [giveaways, setGiveaways] = useState([]);
  const [loading, setLoading] = useState(true);
  const skull = useSkull();

  useEffect(() => {
    loadGiveaways();
  }, []);

  const loadGiveaways = async () => {
    try {
      const result = await getGiveaways();
      if (result.success) {
        setGiveaways(result.giveaways);
      }
    } catch (err) {
      console.error('Failed to load giveaways:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader text="Dark is summoning giveaways..." fullscreen />;

  return (
    <div className="home-page">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg"></div>
        <div className="hero-content">
          <img src={skull} alt="Dark" className="hero-icon" />
          <h1 className="hero-title">
            <span className="hero-gradient">DarkFortune</span>
          </h1>
          <p className="hero-subtitle">
            Dark is hosting giveaways for the chosen ones. Enter if you dare.
          </p>
        </div>
      </section>

      {/* Giveaway Grid */}
      <section className="giveaways-section">
        <h2 className="section-title">
          <Gift size={20} />
          Dark's Active Giveaways
        </h2>

        {giveaways.length === 0 ? (
          <div className="empty-giveaways">
            <span className="empty-icon"><Moon size={40} /></span>
            <h3>No giveaways right now</h3>
            <p>Dark is preparing something special. Check back soon!</p>
          </div>
        ) : (
          <div className="giveaway-grid">
            {giveaways.map(g => (
              <GiveawayCard key={g.id} giveaway={g} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
