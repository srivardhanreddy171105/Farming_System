import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// Wraps auth pages (login/register) — redirects logged-in users to their dashboard
export default function PublicRoute({ children }) {
  const { currentUser, userData, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'var(--bg)' }}>
        <div style={{ width:40, height:40, border:'3px solid var(--leaf)', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  // If user is already logged in, redirect to their dashboard
  if (currentUser) {
    if (userData?.role === 'buyer') return <Navigate to="/buyer-dash" replace />;
    if (userData?.role === 'government') return <Navigate to="/gov-dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
}
