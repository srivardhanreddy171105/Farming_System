import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  LayoutDashboard, Microscope, CloudSun, Droplets,
  Package, TrendingUp, Handshake, Tractor, Bot,
  BarChart3, Wheat, Users, MessageSquare, ShoppingCart, History
} from 'lucide-react'

const FARMER_NAV = [
  { section: 'farming' },
  { id: '/',           icon: LayoutDashboard, key: 'dashboard' },
  { id: '/disease',    icon: Microscope,      key: 'disease' },
  { id: '/weather',    icon: CloudSun,        key: 'weather' },
  { id: '/irrigation', icon: Droplets,        key: 'irrigation' },
  { id: '/crop-rec',   icon: Wheat,           key: 'cropRec' },
  { section: 'postharvest' },
  { id: '/shelf',      icon: Package,         key: 'shelf' },
  { id: '/market',     icon: TrendingUp,      key: 'market' },
  { id: '/buyers',     icon: Handshake,       key: 'buyers' },
  { section: 'community' },
  { id: '/network',    icon: Users,           key: 'network' },
  { section: 'services' },
  { id: '/rental',     icon: Tractor,         key: 'rental' },
  { id: '/assistant',  icon: Bot,             key: 'assistant', badge: 'AI' },
  { id: '/history',    icon: History,         key: 'history' },
]

const BUYER_NAV = [
  { section: 'marketplace' },
  { id: '/buyer-dash', icon: LayoutDashboard, key: 'buyerDash' },
  { id: '/market',     icon: TrendingUp,      key: 'market' },
  { id: '/buyers',     icon: Handshake,       key: 'buyers' },
  { section: 'community' },
  { id: '/network',    icon: Users,           key: 'network' },
  { section: 'services' },
  { id: '/rental',     icon: Tractor,         key: 'rental' },
  { id: '/assistant',  icon: Bot,             key: 'assistant', badge: 'AI' },
  { id: '/history',    icon: History,         key: 'history' },
]

const GOV_NAV = [
  { section: 'government' },
  { id: '/gov-dashboard', icon: BarChart3, key: 'analytics' },
]

export default function Sidebar({ t }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { userData } = useAuth()

  const role = userData?.role || 'farmer'
  const NAV = role === 'government' ? GOV_NAV : role === 'buyer' ? BUYER_NAV : FARMER_NAV

  return (
    <aside className="sidebar">
      {NAV.map((item, i) => {
        if (item.section) {
          return <div key={i} className="sidebar-section">{t[item.section] || item.section.toUpperCase()}</div>
        }
        const Icon = item.icon
        const active = item.id === '/' || item.id === '/buyer-dash'
          ? pathname === item.id
          : pathname.startsWith(item.id)
        return (
          <button key={item.id} className={`nav-link${active ? ' active' : ''}`} onClick={() => navigate(item.id)}>
            <span className="nav-icon"><Icon size={17} strokeWidth={1.8} /></span>
            <span>{t[item.key] || item.key}</span>
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </button>
        )
      })}
    </aside>
  )
}
