import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginWithGoogle, loginWithEmail, auth, db } from '../firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function Login() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState('');
  const [message, setMessage]   = useState('');
  const [loading, setLoading]   = useState(false);
  const navigate = useNavigate();

  // Navigate immediately — ProtectedRoute + AuthContext handle role-based redirect
  async function handleEmailLogin(e) {
    e.preventDefault();
    try {
      setError(''); setMessage(''); setLoading(true);
      await loginWithEmail(email, password);
      navigate('/');
    } catch (err) {
      const msg = err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password'
        ? 'Incorrect email or password. Please try again.'
        : err.code === 'auth/user-not-found'
        ? 'No account found with this email.'
        : err.code === 'auth/too-many-requests'
        ? 'Too many failed attempts. Please try again later.'
        : 'Login failed. Please check your credentials.';
      setError(msg);
    } finally { setLoading(false); }
  }

  async function handleGoogleLogin() {
    try {
      setError(''); setMessage(''); setLoading(true);
      const cred = await loginWithGoogle();
      const docRef = doc(db, 'users', cred.user.uid);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        // First-time Google user — create profile as Farmer
        await setDoc(docRef, {
          uid: cred.user.uid,
          email: cred.user.email,
          name: cred.user.displayName || 'Farmer',
          role: 'farmer',
          createdAt: new Date().toISOString()
        });
      }
      navigate('/');
    } catch (err) {
      console.error('Google sign-in error:', err.code, err.message);
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        // User closed the popup — don't show an error
      } else if (err.code === 'auth/unauthorized-domain') {
        setError('This domain is not authorized for Google sign-in. Add it in Firebase Console → Authentication → Settings → Authorized domains.');
      } else {
        setError(`Google sign-in failed: ${err.code || err.message}`);
      }
    } finally { setLoading(false); }
  }

  async function handleForgotPassword() {
    if (!email) return setError('Please enter your email address first.');
    try {
      await sendPasswordResetEmail(auth, email);
      setError('');
      setMessage('Password reset email sent! Check your inbox.');
    } catch (err) {
      setError(err.code === 'auth/user-not-found' ? 'No account with this email.' : err.message);
    }
  }

  return (
    <div className="auth-viewport">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
        <div className="auth-grid-lines" />
      </div>

      <div className="auth-card auth-card-wide">
        <div className="auth-logo-wrap">
          <div className="auth-logo-icon">🌱</div>
          <div>
            <h1 className="auth-brand">Uzhavar<span className="auth-brand-dot">.</span></h1>
            <p className="auth-tagline">Secure Authentication</p>
          </div>
        </div>

        <h2 className="auth-heading">Welcome back</h2>
        <p className="auth-subheading">Sign in to access your dashboard</p>

        {error   && <div className="auth-alert auth-alert-error">{error}</div>}
        {message && <div className="auth-alert auth-alert-success">{message}</div>}

        <button type="button" onClick={handleGoogleLogin} disabled={loading} className="auth-google-btn">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" width="20" height="20" alt="Google" />
          Continue with Google
        </button>

        <div className="auth-divider"><span>or sign in with email</span></div>

        <form onSubmit={handleEmailLogin} className="auth-form">
          <div className="auth-field-wrap">
            <label className="auth-label">Email Address</label>
            <div className="auth-input-box">
              <span className="auth-input-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/>
                </svg>
              </span>
              <input type="email" className="auth-input" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
            </div>
          </div>

          <div className="auth-field-wrap">
            <div className="auth-label-row">
              <label className="auth-label">Password</label>
              <button type="button" className="auth-link-btn" onClick={handleForgotPassword}>Forgot password?</button>
            </div>
            <div className="auth-input-box">
              <span className="auth-input-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </span>
              <input type={showPass ? 'text' : 'password'} className="auth-input auth-input-padded-right" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
              <button type="button" className="auth-eye-btn" onClick={() => setShowPass(v => !v)}>
                {showPass ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="auth-submit-btn">
            {loading ? <span className="auth-spinner-wrap"><span className="auth-spinner" /> Signing in…</span> : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer-text">
          Don't have an account?{' '}
          <Link to="/register" className="auth-link">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
