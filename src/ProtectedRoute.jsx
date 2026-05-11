import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from './context/UserContext';

export function ParticipantRoute({ children }) {
  const { isLoggedIn } = useUser();
  const location = useLocation();

  if (!isLoggedIn) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return children;
}

export function AdminRoute({ children }) {
  const { isAdmin } = useUser();

  if (!isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
