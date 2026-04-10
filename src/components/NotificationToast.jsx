import { useState, useEffect } from 'react'
import { X, Bell, CloudRain, TrendingUp, AlertTriangle } from 'lucide-react'

export default function NotificationToast({ weather }) {
  const [toasts, setToasts] = useState([])

  // Generate notifications based on weather and time
  useEffect(() => {
    const newToasts = []

    if (weather?.forecast?.[0]?.rainProb > 60) {
      newToasts.push({
        id: 'rain-alert',
        type: 'warning',
        icon: <CloudRain size={14} />,
        message: `Rain expected today (${weather.forecast[0].rainProb}% probability). Ensure drainage is clear.`,
      })
    }

    if (weather?.temp > 40) {
      newToasts.push({
        id: 'heat-alert',
        type: 'danger',
        icon: <AlertTriangle size={14} />,
        message: `Extreme heat: ${weather.temp}°C. Irrigate crops early morning.`,
      })
    }

    // Market update notification (always show one)
    newToasts.push({
      id: 'market-update',
      type: 'info',
      icon: <TrendingUp size={14} />,
      message: 'Market prices updated. Tomato prices trending up.',
    })

    setToasts(newToasts)
  }, [weather])

  const dismiss = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }

  // Auto-dismiss after 10 seconds
  useEffect(() => {
    if (toasts.length === 0) return
    const timer = setTimeout(() => {
      setToasts(prev => prev.slice(1))
    }, 10000)
    return () => clearTimeout(timer)
  }, [toasts.length])

  if (toasts.length === 0) return null

  return (
    <div className="toast-container">
      {toasts.map(toast => (
        <div key={toast.id} className={`toast ${toast.type === 'warning' ? 'toast-warning' : toast.type === 'danger' ? 'toast-danger' : ''}`}>
          {toast.icon}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button className="toast-close" onClick={() => dismiss(toast.id)}>
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  )
}
