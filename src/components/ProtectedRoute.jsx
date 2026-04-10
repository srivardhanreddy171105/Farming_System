import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, userData, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'var(--bg)' }}>
        <div style={{ width:40, height:40, border:'3px solid var(--leaf)', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && userData && !allowedRoles.includes(userData.role)) {
    // Redirect based on actual role
    if (userData.role === 'buyer') {
      return <Navigate to="/buyer-dash" replace />;
    } else if (userData.role === 'government') {
      return <Navigate to="/gov-dashboard" replace />;
    } else {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}
