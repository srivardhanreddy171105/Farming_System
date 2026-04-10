import { Bot, AlertTriangle, KeyRound } from 'lucide-react'

export function Spinner({ large }) {
  return <div className={`spinner${large ? ' spinner-lg' : ''}`} />
}

export function Alert({ type, children }) {
  return <div className={`alert alert-${type}`}>{children}</div>
}

export function StatCard({ accent, label, value, sub, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-accent" style={{ background: accent }} />
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-sub">{sub}</div>
      <div className="stat-icon">{icon}</div>
    </div>
  )
}

export function AIResult({ title, children }) {
  return (
    <div className="ai-result">
      <div className="ai-result-title" style={{ display:'flex', alignItems:'center', gap:6 }}>
        <Bot size={15} strokeWidth={1.8} /> {title || 'AI Recommendation'}
      </div>
      <div className="ai-result-body">{children}</div>
    </div>
  )
}

export function Badge({ type = 'gray', children }) {
  return <span className={`badge badge-${type}`}>{children}</span>
}

export function NoAPIKeyBanner() {
  return (
    <div className="alert alert-warning" style={{ flexDirection:'column', gap:6 }}>
      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
        <KeyRound size={15} />
        <strong>API Key Not Set</strong>
      </div>
      <div style={{ fontSize:13 }}>
        The Grok API key is missing. Please ensure it is configured as VITE_GROQ_KEY_1 in your local .env file securely. You may need to restart your development server.
      </div>
    </div>
  )
}
