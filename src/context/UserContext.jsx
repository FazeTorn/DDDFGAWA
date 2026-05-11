import { createContext, useContext, useState, useEffect } from 'react';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('darkfortune_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [adminToken, setAdminToken] = useState(() => {
    return localStorage.getItem('darkfortune_admin_token') || null;
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('darkfortune_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('darkfortune_user');
    }
  }, [user]);

  useEffect(() => {
    if (adminToken) {
      localStorage.setItem('darkfortune_admin_token', adminToken);
    } else {
      localStorage.removeItem('darkfortune_admin_token');
    }
  }, [adminToken]);

  const login = (tornName, tornId) => {
    setUser({ tornName, tornId });
  };

  const logout = () => {
    setUser(null);
  };

  const adminLogin = (token) => {
    setAdminToken(token);
  };

  const adminLogout = () => {
    setAdminToken(null);
  };

  const isLoggedIn = !!user;
  const isAdmin = !!adminToken;

  return (
    <UserContext.Provider value={{
      user, login, logout,
      adminToken, adminLogin, adminLogout,
      isLoggedIn, isAdmin
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
