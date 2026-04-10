import { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let userUnsub = null;

    const authUnsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Set user AND stop loading immediately — don't wait for Firestore
        setCurrentUser(user);
        setLoading(false);

        // Load user profile in background (non-blocking)
        const docRef = doc(db, 'users', user.uid);
        userUnsub = onSnapshot(docRef, (docSnap) => {
          setUserData(docSnap.exists() ? docSnap.data() : null);
        }, (error) => {
          console.error('Error fetching user data:', error);
        });

      } else {
        if (userUnsub) {
          userUnsub();
          userUnsub = null;
        }
        setCurrentUser(null);
        setUserData(null);
        setLoading(false);
      }
    });

    return () => {
      authUnsub();
      if (userUnsub) userUnsub();
    };
  }, []);

  const value = {
    currentUser,
    userData,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          height: '100vh', background: '#0f1a12', color: '#e2e8f0',
          flexDirection: 'column', gap: 16
        }}>
          <div style={{ fontSize: 48, animation: 'pulse 1.5s ease-in-out infinite' }}>🌱</div>
          <div style={{ fontSize: 16, fontWeight: 600, letterSpacing: 1 }}>Uzhavar Sethu</div>
          <div style={{
            width: 36, height: 36, border: '3px solid #22c55e',
            borderTopColor: 'transparent', borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }} />
        </div>
      ) : children}
    </AuthContext.Provider>
  );
}
