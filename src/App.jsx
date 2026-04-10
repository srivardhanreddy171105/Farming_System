import { useState, useEffect, lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Navbar    from './components/Navbar'
import Sidebar   from './components/Sidebar'
import ErrorBoundary from './components/ErrorBoundary'
import NotificationToast from './components/NotificationToast'

// Lazy-loaded pages — only load when navigated to (code-splitting)
const Dashboard        = lazy(() => import('./pages/Dashboard'))
const DiseasePage      = lazy(() => import('./pages/Disease'))
const WeatherPage      = lazy(() => import('./pages/Weather'))
const MarketPage       = lazy(() => import('./pages/Market'))
const BuyersPage       = lazy(() => import('./pages/Buyers'))
const IrrigationPage   = lazy(() => import('./pages/Irrigation'))
const ShelfPage        = lazy(() => import('./pages/Shelf'))
const RentalPage       = lazy(() => import('./pages/Rental'))
const AssistantPage    = lazy(() => import('./pages/Assistant'))
const FarmerNetwork    = lazy(() => import('./pages/FarmerNetwork'))
const CropRecommendation = lazy(() => import('./pages/CropRecommendation'))
const BuyerDashboard   = lazy(() => import('./pages/BuyerDashboard'))
const HistoryPage      = lazy(() => import('./pages/HistoryPage'))
const Login            = lazy(() => import('./pages/Login'))
const Register         = lazy(() => import('./pages/Register'))
const GovDashboard     = lazy(() => import('./pages/GovDashboard'))

import ProtectedRoute from './components/ProtectedRoute'
import PublicRoute from './components/PublicRoute'
import { T }        from './utils/translations'
import { fetchWeather } from './utils/weather'
import { AuthProvider, useAuth } from './contexts/AuthContext'

// Page loading fallback
function PageLoader() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '60vh', flexDirection: 'column', gap: 12
    }}>
      <div style={{
        width: 32, height: 32, border: '3px solid var(--leaf, #22c55e)',
        borderTopColor: 'transparent', borderRadius: '50%',
        animation: 'spin 0.8s linear infinite'
      }} />
      <div style={{ fontSize: 13, color: 'var(--text-muted, #94a3b8)' }}>Loading…</div>
    </div>
  )
}

const DEFAULT_LOCATION = { name:'Tiruchirappalli', state:'Tamil Nadu', country:'India', lat:10.7905, lon:78.7047 }

export default function App() {
  return (
    <AuthProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </AuthProvider>
  )
}

function AppContent() {
  const [lang, setLang]         = useState('en')
  const [location, setLocation] = useState(DEFAULT_LOCATION)
  const [weather, setWeather]   = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(true)
  const { currentUser } = useAuth()

  const t = T[lang]

  useEffect(() => {
    document.body.classList.toggle('tamil-mode', lang === 'ta')
  }, [lang])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setWeatherLoading(true)
      try {
        const data = await fetchWeather(location.lat, location.lon)
        if (!cancelled) setWeather(data)
      } catch (e) {
        console.error('Weather fetch failed:', e)
      }
      if (!cancelled) setWeatherLoading(false)
    }
    load()
    const interval = setInterval(load, 30 * 60 * 1000)
    return () => { cancelled = true; clearInterval(interval) }
  }, [location])

  const handleLocationChange = (loc) => setLocation(loc)
  const toggleLang = () => setLang(l => l === 'en' ? 'ta' : 'en')
  const sharedProps = { t, lang, weather, location, loadingWeather: weatherLoading, currentUser }

  return (
    <div className="app-wrapper">
      {currentUser && <Navbar t={t} weather={weather} location={location} onToggleLang={toggleLang} />}
      {currentUser && <NotificationToast weather={weather} />}
      <div className="app-body">
        {currentUser && <Sidebar t={t} />}
        <main
          className="main-content"
          style={!currentUser ? { padding: 0, maxWidth: 'none', margin: 0 } : undefined}
        >
          <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* ── Public Auth Routes (redirect if already logged in) ── */}
            <Route path="/login"           element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register"        element={<PublicRoute><Register /></PublicRoute>} />

            {/* ── Farmer-Only Routes ── */}
            <Route path="/"           element={<ProtectedRoute allowedRoles={['farmer', 'admin']}><Dashboard       {...sharedProps} /></ProtectedRoute>} />
            <Route path="/disease"    element={<ProtectedRoute allowedRoles={['farmer', 'admin']}><DiseasePage     {...sharedProps} /></ProtectedRoute>} />
            <Route path="/weather"    element={<ProtectedRoute allowedRoles={['farmer', 'admin']}><WeatherPage     {...sharedProps} onLocationChange={handleLocationChange} /></ProtectedRoute>} />
            <Route path="/irrigation" element={<ProtectedRoute allowedRoles={['farmer', 'admin']}><IrrigationPage  {...sharedProps} /></ProtectedRoute>} />
            <Route path="/crop-rec"   element={<ProtectedRoute allowedRoles={['farmer', 'admin']}><CropRecommendation {...sharedProps} /></ProtectedRoute>} />
            <Route path="/shelf"      element={<ProtectedRoute allowedRoles={['farmer', 'admin']}><ShelfPage       {...sharedProps} /></ProtectedRoute>} />

            {/* ── Shared Routes (Farmer + Buyer) ── */}
            <Route path="/market"     element={<ProtectedRoute allowedRoles={['farmer', 'buyer', 'admin']}><MarketPage      {...sharedProps} /></ProtectedRoute>} />
            <Route path="/buyers"     element={<ProtectedRoute allowedRoles={['farmer', 'buyer', 'admin']}><BuyersPage      {...sharedProps} /></ProtectedRoute>} />
            <Route path="/rental"     element={<ProtectedRoute allowedRoles={['farmer', 'buyer', 'admin']}><RentalPage      {...sharedProps} /></ProtectedRoute>} />
            <Route path="/assistant"  element={<ProtectedRoute allowedRoles={['farmer', 'buyer', 'admin']}><AssistantPage   {...sharedProps} /></ProtectedRoute>} />
            <Route path="/network"    element={<ProtectedRoute allowedRoles={['farmer', 'buyer', 'admin']}><FarmerNetwork   {...sharedProps} /></ProtectedRoute>} />

            <Route path="/history"    element={<ProtectedRoute allowedRoles={['farmer', 'buyer', 'admin']}><HistoryPage     {...sharedProps} /></ProtectedRoute>} />

            {/* ── Buyer-Only Routes ── */}
            <Route path="/buyer-dash" element={<ProtectedRoute allowedRoles={['buyer', 'admin']}><BuyerDashboard {...sharedProps} /></ProtectedRoute>} />

            {/* ── Government ── */}
            <Route path="/gov-dashboard" element={<ProtectedRoute allowedRoles={['government', 'admin']}><GovDashboard {...sharedProps} /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<ProtectedRoute><Dashboard {...sharedProps} /></ProtectedRoute>} />
          </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  )
}
