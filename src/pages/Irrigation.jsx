import { useState } from 'react'
import { AIResult } from '../components/UI'

const CROP_BASE  = { paddy:8000, tomato:4000, onion:3000, banana:6000, sugarcane:9000 }
const SOIL_MULT  = { clay:0.9, loam:1.0, sandy:1.3, black:0.85 }
const CROP_STAGE = {
  paddy:    ['Nursery (0–25d)', 'Transplanting (25–45d)', 'Tillering (45–70d)', 'Panicle (70–100d)', 'Ripening (100–120d)'],
  tomato:   ['Seedling (0–20d)', 'Vegetative (20–40d)', 'Flowering (40–60d)', 'Fruiting (60–85d)', 'Harvest (85–100d)'],
  onion:    ['Seedling (0–15d)', 'Vegetative (15–45d)', 'Bulbing (45–75d)', 'Maturity (75–100d)'],
  banana:   ['Establishment (0–60d)', 'Vegetative (60–180d)', 'Flowering (180–270d)', 'Bunch fill (270–360d)'],
  sugarcane:['Germination (0–30d)', 'Tillering (30–120d)', 'Grand growth (120–270d)', 'Maturity (270–360d)'],
}

export default function IrrigationPage({ t, weather }) {
  const [crop, setCrop]       = useState('tomato')
  const [soil, setSoil]       = useState('loam')
  const [area, setArea]       = useState(2)
  const [moisture, setMoisture] = useState(45)
  const [stage, setStage]     = useState(0)

  const rainBonus  = weather?.forecast?.[0]?.rainSum ?? 0
  const tempFactor = weather?.temp > 35 ? 1.15 : weather?.temp > 30 ? 1.0 : 0.9

  const baseLiters = CROP_BASE[crop] * SOIL_MULT[soil] * area * Math.max(0, (70 - moisture) / 40) * tempFactor
  const litres = Math.max(0, Math.round((baseLiters - rainBonus * 400) / 100) * 100)

  const adviceText =
    moisture < 35 ? `🚨 Critical! Irrigate immediately — crop stress and wilting risk is HIGH. Apply ${litres.toLocaleString('en-IN')}L right now, split into two sessions if possible.`
    : moisture < 55 ? `⚠️ Below optimal. Irrigate today with ${litres.toLocaleString('en-IN')}L. Best time: 5–7 AM to minimise evaporation in ${weather?.temp ?? 32}°C heat.`
    : moisture < 72 ? `✅ Good levels. Light top-up of ${litres.toLocaleString('en-IN')}L recommended. ${weather?.forecast?.[1]?.rainProb > 50 ? 'Rain expected tomorrow — you may skip.' : 'Irrigate tomorrow morning.'}`
    : `💧 Soil saturated. Skip irrigation today. Ensure drainage channels are clear to prevent root rot and fungal disease.`

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>{t.irrigationTitle}</h1>
        <p>{t.irrigationSubtitle}</p>
      </div>

      <div className="grid-2">
        {/* Controls */}
        <div className="card">
          <div className="card-title">⚙️ Crop & Field Settings</div>

          <div className="form-group">
            <label className="form-label">Crop</label>
            <select className="form-input form-select" value={crop}
              onChange={e => { setCrop(e.target.value); setStage(0) }}>
              {Object.keys(CROP_BASE).map(c => (
                <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Growth Stage</label>
            <select className="form-input form-select" value={stage} onChange={e => setStage(+e.target.value)}>
              {CROP_STAGE[crop].map((s, i) => <option key={i} value={i}>{s}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Soil Type</label>
            <select className="form-input form-select" value={soil} onChange={e => setSoil(e.target.value)}>
              <option value="clay">Clay (Red Soil)</option>
              <option value="loam">Loamy</option>
              <option value="sandy">Sandy</option>
              <option value="black">Black Cotton Soil</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Land Area — <strong>{area} acres</strong></label>
            <div className="range-row">
              <input className="range-input" type="range" min={0.5} max={15} step={0.5}
                value={area} onChange={e => setArea(+e.target.value)} />
              <div className="range-val">{area} ac</div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Current Soil Moisture — <strong>{moisture}%</strong></label>
            <div className="range-row">
              <input className="range-input" type="range" min={10} max={95}
                value={moisture} onChange={e => setMoisture(+e.target.value)} />
              <div className="range-val">{moisture}%</div>
            </div>
            <div className="moisture-track mt-2">
              <div className="moisture-fill" style={{ width: `${moisture}%` }} />
            </div>
            <div className="flex justify-between text-xs text-muted mt-1">
              <span>Dry 10%</span><span>Optimal 60–75%</span><span>Saturated 95%</span>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="flex-col gap-4">
          <div className="card-hero" style={{ borderRadius:'var(--radius)' }}>
            <div style={{ fontSize:12, opacity:0.7, marginBottom:6, textTransform:'uppercase', letterSpacing:'0.08em' }}>
              RECOMMENDED TODAY
            </div>
            <div style={{ fontFamily:'Fraunces,serif', fontSize:'3.5rem', fontWeight:900, color:'var(--leaf-bright)', lineHeight:1 }}>
              {litres.toLocaleString('en-IN')}
            </div>
            <div style={{ color:'rgba(255,255,255,0.8)', fontSize:14, marginTop:4 }}>{t.litersToday}</div>
            <div style={{ color:'rgba(255,255,255,0.6)', fontSize:12, marginTop:6 }}>
              {moisture < 55 ? t.bestTime : 'Next irrigation: Day after tomorrow'}
            </div>
            {weather && (
              <div style={{ marginTop:12, fontSize:12, opacity:0.75 }}>
                🌡️ Temp: {weather.temp}°C · 🌧️ Rain today: {weather.rain}mm
                {weather.forecast?.[1]?.rainProb > 50 && ` · 🌧️ ${weather.forecast[1].rainProb}% rain tomorrow`}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">📊 Water Budget Breakdown</div>
            {[
              { label:'Crop base requirement', val: Math.round(CROP_BASE[crop] * area), color:'var(--leaf)' },
              { label:'Soil retention factor', val: Math.round(CROP_BASE[crop] * area * SOIL_MULT[soil]), color:'var(--sky-blue)' },
              { label:'Moisture adjustment', val: litres, color:'var(--forest-mid)' },
            ].map((row, i) => {
              const pct = Math.min(100, Math.round((row.val / (CROP_BASE[crop] * area * 1.3)) * 100))
              return (
                <div key={i} className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span>{row.label}</span>
                    <span className="font-bold">{row.val.toLocaleString('en-IN')} L</span>
                  </div>
                  <div className="moisture-track">
                    <div style={{ height:'100%', width:`${pct}%`, borderRadius:10, background: row.color, transition:'width 0.5s' }} />
                  </div>
                </div>
              )
            })}
          </div>

          <AIResult title="Irrigation Advisory">
            {adviceText}
          </AIResult>
        </div>
      </div>

      {/* Method guide */}
      <div className="card mt-4">
        <div className="card-title">🚿 Irrigation Method Guide</div>
        <div className="grid-3">
          {[
            { icon:'💧', name:'Drip Irrigation', crops:'Tomato, Onion, Banana', saving:'40–60% water saving', best:true },
            { icon:'🌊', name:'Flood / Furrow', crops:'Paddy, Sugarcane', saving:'Traditional method', best:false },
            { icon:'🚿', name:'Sprinkler', crops:'Groundnut, Pulses', saving:'20–30% water saving', best:false },
          ].map((m, i) => (
            <div key={i} style={{
              padding:14, borderRadius:'var(--radius-sm)',
              background: m.best ? '#F0FDF4' : 'var(--bg)',
              border: m.best ? '1.5px solid #BBF7D0' : '1px solid var(--border)'
            }}>
              <div style={{ fontSize:'1.5rem', marginBottom:6 }}>{m.icon}</div>
              <div className="font-bold text-sm">{m.name}</div>
              <div className="text-xs text-muted mt-1">{m.crops}</div>
              <div className="text-xs mt-1" style={{ color: m.best ? 'var(--forest-mid)' : 'var(--text-muted)' }}>
                {m.saving}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
