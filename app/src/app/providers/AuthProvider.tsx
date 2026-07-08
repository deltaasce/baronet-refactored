import React, { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext({ user: null, loading: false });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Simulate anonymous sign-in
    setUser({ uid: 'anon_12345', isAnonymous: true });
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
