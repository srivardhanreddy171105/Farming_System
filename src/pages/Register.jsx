import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerWithEmail, loginWithGoogle, db } from '../firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function Register() {
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole]         = useState('farmer');
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const navigate = useNavigate();

  async function handleRegister(e) {
    e.preventDefault();
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    
    try {
      setError(''); setLoading(true);
      const userCredential = await registerWithEmail(email, password);
      
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        name: name,
        role: role,
        createdAt: new Date().toISOString()
      }, { merge: true });

      if (role === 'buyer') navigate('/buyer-dash');
      else navigate('/');
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') setError('This email is already registered.');
      else setError('Failed to register. Please try again.');
    } finally { setLoading(false); }
  }

  async function handleGoogleLogin() {
    try {
      setError(''); setLoading(true);
      const userCredential = await loginWithGoogle();
      
      const docRef = doc(db, 'users', userCredential.user.uid);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        await setDoc(docRef, {
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          name: userCredential.user.displayName || 'User',
          role: role,
          createdAt: new Date().toISOString()
        }, { merge: true });
        
        if (role === 'buyer') navigate('/buyer-dash');
        else navigate('/');
      } else {
        // They already exist, respect their existing role
        const existingRole = docSnap.data().role;
        if (existingRole === 'buyer') navigate('/buyer-dash');
        else navigate('/');
      }
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError('Google sign-in failed. Please try again.');
      }
    } finally { setLoading(false); }
  }

  return (
    <div className="auth-viewport">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
        <div className="auth-grid-lines" />
      </div>

      <div className="auth-card auth-card-wide" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="auth-logo-wrap" style={{ marginBottom: 16 }}>
          <div className="auth-logo-icon">🌱</div>
          <div>
            <h1 className="auth-brand">Uzhavar<span className="auth-brand-dot">.</span></h1>
            <p className="auth-tagline">Join our community</p>
          </div>
        </div>

        <h2 className="auth-heading">Create an account</h2>
        <p className="auth-subheading">Get started by filling out the details below</p>

        {error && <div className="auth-alert auth-alert-error">{error}</div>}

        <button type="button" onClick={handleGoogleLogin} disabled={loading} className="auth-google-btn">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" width="20" height="20" alt="Google" />
          Register with Google
        </button>

        <div className="auth-divider"><span>or register with email</span></div>

        {/* ── Role Selection Toggle ── */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, background: 'var(--bg)', padding: 6, borderRadius: 12 }}>
          <button
            type="button"
            style={{
              flex: 1, padding: '10px 0', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer', transition: 'all 0.2s',
              background: role === 'farmer' ? 'var(--leaf)' : 'transparent', color: role === 'farmer' ? '#fff' : 'var(--text-muted)'
            }}
            onClick={() => setRole('farmer')}
          >
            I am a Farmer
          </button>
          <button
            type="button"
            style={{
              flex: 1, padding: '10px 0', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer', transition: 'all 0.2s',
              background: role === 'buyer' ? 'var(--sky-blue)' : 'transparent', color: role === 'buyer' ? '#fff' : 'var(--text-muted)'
            }}
            onClick={() => setRole('buyer')}
          >
            I am a Buyer
          </button>
        </div>

        <form onSubmit={handleRegister} className="auth-form">
          <div className="auth-field-wrap">
            <label className="auth-label">Full Name</label>
            <div className="auth-input-box">
              <span className="auth-input-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              </span>
              <input type="text" className="auth-input" placeholder="e.g. John Doe" value={name} onChange={e => setName(e.target.value)} required />
            </div>
          </div>

          <div className="auth-field-wrap">
            <label className="auth-label">Email Address</label>
            <div className="auth-input-box">
              <span className="auth-input-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/>
                </svg>
              </span>
              <input type="email" className="auth-input" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>

          <div className="auth-field-wrap">
            <label className="auth-label">Password</label>
            <div className="auth-input-box">
              <span className="auth-input-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </span>
              <input type={showPass ? 'text' : 'password'} className="auth-input auth-input-padded-right" placeholder="Min. 6 characters" value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" className="auth-eye-btn" onClick={() => setShowPass(v => !v)}>
                {showPass ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="auth-submit-btn" style={{ background: role === 'buyer' ? 'linear-gradient(135deg, #0EA5E9, #38BDF8)' : '' }}>
            {loading ? <span className="auth-spinner-wrap"><span className="auth-spinner" /> Creating account…</span> : `Register as ${role === 'buyer' ? 'Buyer' : 'Farmer'}`}
          </button>
        </form>

        <p className="auth-footer-text" style={{ marginTop: 24 }}>
          Already have an account?{' '}
          <Link to="/login" className="auth-link">Sign in instead</Link>
        </p>
      </div>
    </div>
  );
}
