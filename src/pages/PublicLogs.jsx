import { useState, useEffect } from 'react';
import { getPublicLogs } from '../services/auditService';
import AuditLogCard from '../components/ui/AuditLogCard';
import Loader from '../components/ui/Loader';
import { ScrollText, FileText } from 'lucide-react';
import './PublicLogs.css';

export default function PublicLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadLogs = async () => {
    try {
      const result = await getPublicLogs(100);
      if (result.success) {
        setLogs(result.logs);
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader text="Dark is gathering the records..." fullscreen />;

  return (
    <div className="public-logs-page">
      <div className="logs-header">
        <h1>
          <FileText size={24} />
          Dark's Activity Log
        </h1>
        <p className="logs-subtitle">
          Everything Dark does is recorded here - transparent and public.
        </p>
      </div>

      <div className="logs-list">
        {logs.length === 0 ? (
          <div className="logs-empty">
            <ScrollText size={40} />
            <p>No activity yet. Dark is waiting...</p>
          </div>
        ) : (
          logs.map(log => (
            <AuditLogCard key={log.id} log={log} />
          ))
        )}
      </div>
    </div>
  );
}
