import { useNavigate } from 'react-router-dom'
import { StatCard, Alert } from '../components/UI'
import {
  Droplets, Thermometer, Wheat, Bell,
  ScanLine, CloudSun, BarChart2, Sprout,
  Bot, Calendar, Users, MessageSquare, AlertTriangle, Wind
} from 'lucide-react'

export default function Dashboard({ t, weather }) {
  const navigate = useNavigate()
  const temp = weather?.temp ?? 32
  const windSpeed = weather?.wind ?? 0
  const humidity = weather?.humidity ?? 0

  // Weather-based alerts
  const hasHighWind = windSpeed > 30
  const hasHeavyRain = weather?.forecast?.[0]?.rainProb > 70
  const hasExtremeHeat = temp > 40

  return (
    <div className="page-enter">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>{t.todayOverview}</h1>
            <p>{t.todaySubtitle}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)', textAlign: 'right' }}>
            <Calendar size={14} />
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Weather-based alerts */}
      {hasHighWind && (
        <Alert type="warning">
          <Wind size={14} style={{ display: 'inline', marginRight: 4 }} />
          <strong>High wind alert!</strong> Wind speed {windSpeed} km/h — secure crop covers and avoid spraying.
        </Alert>
      )}
      {hasHeavyRain && (
        <Alert type="danger">
          <AlertTriangle size={14} style={{ display: 'inline', marginRight: 4 }} />
          <strong>Heavy rain expected today</strong> ({weather.forecast[0].rainProb}% probability). Ensure drainage channels are clear.
        </Alert>
      )}
      {hasExtremeHeat && (
        <Alert type="warning">
          <Thermometer size={14} style={{ display: 'inline', marginRight: 4 }} />
          <strong>Extreme heat alert!</strong> {temp}°C — irrigate crops early morning and provide shade for livestock.
        </Alert>
      )}

      <Alert type="danger">
        <strong>Leaf blight risk HIGH</strong> for paddy this week — apply fungicide preventively.{' '}
        {weather?.forecast?.[2]?.rainProb > 60 && `Heavy rain expected in 2 days.`}
      </Alert>
      <Alert type="warning">
        Tomato harvest window opens in <strong>5–8 days</strong>. Monitor for early blight in current humid conditions.
      </Alert>

      <div className="grid-4 mt-4 mb-4">
        <StatCard accent="var(--leaf)"       label={t.soilMoisture}  value="62%"          sub={t.optimal}        icon={<Droplets     size={22} color="var(--leaf)"      strokeWidth={1.6} />} />
        <StatCard accent="var(--sun)"        label={t.todayTemp}     value={`${temp}°C`}  sub={t.highHeat}       icon={<Thermometer  size={22} color="var(--sun)"       strokeWidth={1.6} />} />
        <StatCard accent="var(--sky-blue)"   label={t.cropHealth}    value="84%"          sub={t.goodCond}       icon={<Wheat        size={22} color="var(--sky-blue)"  strokeWidth={1.6} />} />
        <StatCard accent="var(--alert-red)"  label={t.activeAlerts}  value="2"            sub={t.needsAttention} icon={<Bell         size={22} color="var(--alert-red)" strokeWidth={1.6} />} />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Wheat size={16} strokeWidth={1.8} /> {t.myCrops}
          </div>
          {[
            { icon: <Sprout size={20} color="#e53e3e" />, name: 'Tomato',       age: '40 days planted',      badge: 'badge-amber', bl: 'Near Harvest', sub: '5–8 days left' },
            { icon: <Wheat  size={20} color="#d97706" />, name: 'Paddy (Samba)', age: '70 days planted',      badge: 'badge-green', bl: 'Growing',       sub: '~50 days left' },
            { icon: <Sprout size={20} color="#6b7280" />, name: 'Onion',         age: 'Planned – next month', badge: 'badge-gray',  bl: 'Planned',       sub: '' },
          ].map((c, i) => (
            <div key={i} className="flex items-center justify-between gap-3 mt-3" style={{ background: 'var(--bg)', padding: '10px 12px', borderRadius: 'var(--radius-sm)' }}>
              <div className="flex items-center gap-3">
                {c.icon}
                <div>
                  <div className="font-bold text-sm">{c.name}</div>
                  <div className="text-xs text-muted mt-1">{c.age}</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className={`badge ${c.badge}`}>{c.bl}</span>
                {c.sub && <div className="text-xs text-muted mt-1">{c.sub}</div>}
              </div>
            </div>
          ))}
        </div>

        <div className="card flex-col gap-4">
          <div>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <ScanLine size={16} strokeWidth={1.8} /> {t.quickActions}
            </div>
            <div className="grid-2" style={{ gap: 8 }}>
              <button className="btn btn-primary" onClick={() => navigate('/disease')} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                <ScanLine size={15} /> {t.scanLeaf}
              </button>
              <button className="btn btn-ghost" onClick={() => navigate('/weather')} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                <CloudSun size={15} /> {t.viewWeather}
              </button>
              <button className="btn btn-ghost" onClick={() => navigate('/market')} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                <BarChart2 size={15} /> {t.checkPrices}
              </button>
              <button className="btn btn-ghost" onClick={() => navigate('/crop-rec')} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                <Wheat size={15} /> {t.cropRec}
              </button>
              <button className="btn btn-ghost" onClick={() => navigate('/network')} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                <Users size={15} /> {t.network}
              </button>
            </div>
            <button className="btn btn-leaf btn-full mt-3" onClick={() => navigate('/assistant')} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
              <Bot size={15} /> {t.askAI}
            </button>
          </div>
          <hr className="divider" />
          <div>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Calendar size={16} strokeWidth={1.8} /> {t.upcoming}
            </div>
            <div className="timeline">
              <div className="timeline-item"><div className="timeline-dot done" /><div className="timeline-title">Tomato Harvest Window</div><div className="timeline-desc">Mar 25–28 · Best time for selling</div></div>
              <div className="timeline-item"><div className="timeline-dot warn" /><div className="timeline-title">Irrigation Due – Paddy</div><div className="timeline-desc">Tomorrow morning · ~4,800 litres</div></div>
              <div className="timeline-item"><div className="timeline-dot" /><div className="timeline-title">Onion Planting Season</div><div className="timeline-desc">Apr 5 · Prepare soil this week</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
