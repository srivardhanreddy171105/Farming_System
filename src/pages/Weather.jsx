import { Spinner, Alert, AIResult } from '../components/UI'
import LocationSearch from '../components/LocationSearch'
import { CAL_EVENTS } from '../utils/data'

const DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa']

export default function WeatherPage({ t, weather, location, onLocationChange, loadingWeather }) {
  const rain2days = weather?.forecast?.[2]?.rainProb > 60 || weather?.forecast?.[3]?.rainProb > 60

  return (
    <div className="page-enter">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>{t.weatherTitle}</h1>
            <p>{t.weatherSubtitle}</p>
          </div>
          <LocationSearch current={location} onSelect={onLocationChange} t={t} />
        </div>
      </div>

      {rain2days && (
        <Alert type="danger">
          ⛈️ <strong>Heavy rain alert</strong> — {weather.forecast[2]?.rainProb}% chance in 2–3 days.
          Harvest tomatoes before then if possible. Secure stored produce and cover fields.
        </Alert>
      )}

      {/* Weather Hero */}
      {loadingWeather ? (
        <div className="card" style={{ textAlign:'center', padding:'2rem' }}>
          <Spinner large />
          <div className="mt-3 text-muted">{t.loadingWeather}</div>
        </div>
      ) : weather ? (
        <>
          <div className="weather-hero">
            <div className="flex justify-between items-center">
              <div>
                <div className="weather-temp">{weather.temp}°C</div>
                <div className="weather-meta">
                  {weather.icon} {location?.name || 'Your Location'}{location?.state ? ', ' + location.state : ''} · Feels like {weather.feelsLike}°C
                </div>
                <div style={{ fontSize:'1rem', marginTop:6, fontWeight:500, opacity:0.9 }}>{weather.desc}</div>
              </div>
              <div style={{ fontSize:'5rem', opacity:0.2, userSelect:'none' }}>{weather.icon}</div>
            </div>
            <div className="weather-stats">
              <div className="weather-stat"><strong>{weather.humidity}%</strong><span>Humidity</span></div>
              <div className="weather-stat"><strong>{weather.wind} km/h</strong><span>Wind</span></div>
              <div className="weather-stat"><strong>{weather.rain} mm</strong><span>Rain now</span></div>
              <div className="weather-stat"><strong>UV {weather.uvIndex}</strong><span>UV Index</span></div>
            </div>
          </div>

          {/* 7-day Forecast */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:6, marginBottom:'1rem' }}>
            {weather.forecast.slice(0,7).map((f, i) => (
              <div key={i} className="forecast-card">
                <div className="forecast-day-name">{f.dayName}</div>
                <div className="forecast-icon">{f.icon}</div>
                <div className="forecast-temp">{f.max}°/{f.min}°</div>
                <div className="forecast-rain">{f.rainProb}% 🌧️</div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="card" style={{ textAlign:'center', padding:'2rem', color:'var(--text-muted)' }}>
          <div style={{ fontSize:'3rem' }}>🌍</div>
          <div className="mt-3">Search for a location above to load live weather</div>
        </div>
      )}

      <div className="grid-2">
        {/* Calendar */}
        <div className="card">
          <div className="card-title">📅 March 2026 Planting Calendar</div>
          <div className="cal-grid">
            {DAYS.map(d => <div key={d} className="cal-hdr">{d}</div>)}
            {/* March 2026 starts on Sunday */}
            {[...Array(31)].map((_, i) => {
              const day = i + 1
              const cls = day === 20 ? 'today' : CAL_EVENTS[day] || ''
              const dotColor = CAL_EVENTS[day]==='plant' ? 'var(--leaf)' : CAL_EVENTS[day]==='harvest' ? 'var(--sun)' : 'var(--alert-red)'
              return (
                <div key={day} className={`cal-day${cls ? ' ' + cls : ''}`}>
                  {day}
                  {CAL_EVENTS[day] && <div className="cal-dot" style={{ background: dotColor }} />}
                </div>
              )
            })}
          </div>
          <div className="flex gap-4 mt-3" style={{ flexWrap:'wrap' }}>
            {[['var(--leaf)','Planting'],['var(--sun)','Harvest'],['var(--alert-red)','Rain Alert']].map(([c,l]) => (
              <div key={l} className="flex items-center gap-2" style={{ fontSize:12 }}>
                <span style={{ width:10, height:10, borderRadius:3, background:c, display:'block' }} />
                {l}
              </div>
            ))}
          </div>
        </div>

        {/* Crop Guide + AI Advisory */}
        <div className="flex-col gap-4">
          <div className="card">
            <div className="card-title">🌾 Tamil Nadu Crop Planting Guide</div>
            <div className="flex-col gap-2">
              {[
                { emoji:'🌾', crop:'Paddy (Kuruvai)', period:'May–Jul · Cauvery delta', badge:'badge-blue', bt:'Plan Ahead' },
                { emoji:'🍅', crop:'Tomato', period:'Harvest window opens in 5–8 days', badge:'badge-amber', bt:'Harvest Soon' },
                { emoji:'🧅', crop:'Onion', period:'Best planting: Apr 1–15', badge:'badge-sky', bt:'Prepare Soil' },
                { emoji:'🌿', crop:'Groundnut', period:'Wait until May–Jun (Kharif)', badge:'badge-gray', bt:'Not Yet' },
              ].map((c, i) => (
                <div key={i} style={{ padding:'10px 12px', background:'var(--bg)', borderRadius:'var(--radius-sm)' }}>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{c.emoji} {c.crop}</span>
                    <span className={`badge ${c.badge}`}>{c.bt}</span>
                  </div>
                  <div className="text-xs text-muted mt-1">{c.period}</div>
                </div>
              ))}
            </div>
          </div>

          {weather && (
            <AIResult title="AI Farming Advice">
              {weather.forecast?.[2]?.rainProb > 60
                ? `Heavy rain expected in 2–3 days. Harvest tomatoes before ${weather.forecast[2]?.dayName}. High humidity (${weather.humidity}%) increases fungal disease risk — apply preventive fungicide on paddy today.`
                : `Good conditions for outdoor work today. Temperature ${weather.temp}°C is ${weather.temp > 35 ? 'high — irrigate in early morning only' : 'suitable for field operations'}. UV index ${weather.uvIndex} — ${weather.uvIndex > 7 ? 'work before 10 AM or after 4 PM' : 'safe for full-day work'}.`
              }
            </AIResult>
          )}
        </div>
      </div>
    </div>
  )
}
