import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { logout } from '../firebase'
import { Leaf, MapPin, CloudRain, Sun, LogOut, LogIn, UserPlus, Globe } from 'lucide-react'

export default function Navbar({ t, weather, location, onToggleLang }) {
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => navigate('/')}>
        <div className="brand-icon"><Leaf size={20} color="#fff" strokeWidth={2} /></div>
        <div className="brand-name">Uzhavar<em>-Sethu</em></div>
      </div>
      <div className="navbar-spacer" />

      {weather && (
        <div className="navbar-pill">
          {weather.temp > 35 ? <Sun size={14} /> : <CloudRain size={14} />}
          &nbsp;{weather.temp}°C · {location?.name || 'Trichy'}
        </div>
      )}
      {weather?.forecast?.[1] && (
        <div className="navbar-pill">
          {weather.forecast[1].rainProb > 50 ? (
            <><CloudRain size={13} /> Rain tmrw {weather.forecast[1].rainProb}%</>
          ) : (
            <><Sun size={13} /> Clear tomorrow</>
          )}
        </div>
      )}

      {currentUser ? (
        <div className="navbar-pill" style={{ display:'flex', gap:'10px', alignItems:'center' }}>
          <span style={{ fontSize:'0.9rem', fontWeight:500 }}>
            {currentUser.displayName || currentUser.email}
          </span>
          <button
            onClick={logout}
            style={{ background:'transparent', border:'none', cursor:'pointer', color:'#EF4444', display:'flex', alignItems:'center', gap:4 }}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      ) : (
        <div className="navbar-pill" style={{ display:'flex', gap:'10px' }}>
          <Link to="/login" style={{ textDecoration:'none', color:'#4DB870', fontWeight:'bold', display:'flex', alignItems:'center', gap:4 }}>
            <LogIn size={14} /> Login
          </Link>
          <Link to="/register" style={{ textDecoration:'none', color:'#4DB870', fontWeight:'bold', display:'flex', alignItems:'center', gap:4 }}>
            <UserPlus size={14} /> Register
          </Link>
        </div>
      )}

      <button className="lang-btn" onClick={onToggleLang} style={{ display:'flex', alignItems:'center', gap:5 }}>
        <Globe size={14} /> {t.langSwitch}
      </button>
    </nav>
  )
}
