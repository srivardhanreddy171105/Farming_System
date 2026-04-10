import { useState } from 'react'
import { callGrok } from '../utils/grok'
import { Alert, Spinner, NoAPIKeyBanner } from '../components/UI'
import { PRICE_DATA } from '../utils/data'

export default function MarketPage({ t }) {
  const [selected, setSelected]   = useState(0)
  const [advLoading, setAdvLoading] = useState(false)
  const [advice, setAdvice]       = useState('Click any row to get an AI-powered sell recommendation for that crop.')
  const [mandi, setMandi]         = useState('Tiruchirappalli APMC')
  const [priceData, setPriceData] = useState(PRICE_DATA)

  // Prices are static — loaded once from PRICE_DATA

  const noKey = false;

  const row = priceData[selected]
  const maxF = Math.max(...row.forecast)
  const minF = Math.min(...row.forecast)
  const barDays = ['Fri','Sat','Sun','Mon','Tue','Wed','Thu']

  const getAdvice = async (idx) => {
    setSelected(idx)
    setAdvLoading(true)
    const c = priceData[idx]
    const prompt = `Give a 2-sentence practical market recommendation for a small farmer in Tamil Nadu.
Crop: ${c.crop}
Current modal price at ${mandi}: ₹${c.modal}/quintal
7-day price forecast (₹/qt): ${c.forecast.join(', ')}
Trend: ${c.trend > 0 ? '+' : ''}${c.trend}%
AI signal: ${c.ai}
Be specific about when to sell and why. Mention the price peak day.`
    try {
      const txt = await callGrok([{ role:'user', content: prompt }],
        'You are an agricultural market analyst for Tamil Nadu. Give concise, practical advice to farmers. Max 2 sentences.')
      setAdvice(txt.trim())
    } catch (err) {
      setAdvice(`Grok API Error: Could not fetch market advice. (${err.message})`)
    }
    setAdvLoading(false)
  }

  return (
    <div className="page-enter">
      <div className="page-header">
        <div className="page-header-row">
          <div><h1>{t.marketTitle}</h1><p>{t.marketSubtitle}</p></div>
          <button className="btn btn-ghost btn-sm" onClick={() => alert('Prices refreshed from ' + mandi + '!')}>
            {t.refresh} Prices
          </button>
        </div>
      </div>

      {noKey && <NoAPIKeyBanner />}
      <Alert type="success"><strong>Tomato &amp; Drumstick</strong> prices forecast to rise 15–20% over next 7 days based on seasonal demand.</Alert>

      <div className="card mb-4">
        <div className="flex justify-between items-center mb-4" style={{ flexWrap:'wrap', gap:8 }}>
          <div className="card-title" style={{ marginBottom:0 }}>Today&apos;s Mandi Prices</div>
          <select className="form-input form-select" style={{ width:'auto', fontSize:13, padding:'7px 32px 7px 12px' }}
            value={mandi} onChange={e => setMandi(e.target.value)}>
            {['Tiruchirappalli APMC','Thanjavur Mandi','Madurai Market','Koyambedu Chennai','Coimbatore APMC'].map(m => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        <div style={{ overflowX:'auto' }}>
          <table className="data-table">
            <thead>
              <tr>{['Crop','Min (₹/qt)','Max (₹/qt)','Modal (₹/qt)','Trend','AI Signal'].map(h => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {priceData.map((r, i) => (
                <tr key={i}
                  style={{ cursor:'pointer', background: selected===i ? 'var(--bg)' : '' }}
                  onClick={() => getAdvice(i)}>
                  <td><span style={{ fontSize:'1rem', marginRight:6 }}>{r.emoji}</span><strong>{r.crop}</strong></td>
                  <td>₹{r.min.toLocaleString('en-IN')}</td>
                  <td>₹{r.max.toLocaleString('en-IN')}</td>
                  <td><strong>₹{r.modal.toLocaleString('en-IN')}</strong></td>
                  <td className={r.trend > 0 ? 'price-up' : r.trend < 0 ? 'price-down' : 'price-flat'}>
                    {r.trend > 0 ? '▲' : r.trend < 0 ? '▼' : '→'} {Math.abs(r.trend)}%
                  </td>
                  <td><span className={`badge ${r.aiColor}`}>{r.ai}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-xs text-muted mt-3">
          👆 Click any row for AI price forecast · Last updated: Today 9:00 AM
        </div>
      </div>

      {/* Forecast chart */}
      <div className="card">
        <div className="flex justify-between items-center mb-4" style={{ flexWrap:'wrap', gap:8 }}>
          <div className="card-title" style={{ marginBottom:0 }}>🔮 7-Day Forecast — {row.emoji} {row.crop}</div>
          <div className="flex gap-2">
            {priceData.slice(0, 5).map((c, i) => (
              <button key={i} className={`btn btn-sm ${selected===i ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => getAdvice(i)}>{c.emoji}</button>
            ))}
          </div>
        </div>

        <div className="bar-chart mb-4">
          {row.forecast.map((val, i) => {
            const pct = maxF === minF ? 70 : Math.round(((val - minF) / (maxF - minF)) * 75 + 20)
            const isPeak = val === maxF
            return (
              <div key={i} className="bar-col">
                {isPeak && <div style={{ fontSize:9, color:'var(--leaf)', fontWeight:800, marginBottom:2 }}>PEAK</div>}
                <div className="bar-fill"
                  style={{ height: pct, background: isPeak ? 'var(--leaf)' : 'var(--forest-light)', opacity: i === 0 ? 0.6 : 1 }}
                  title={`₹${val}/qt`}
                />
                <div className="bar-val">₹{(val/1000).toFixed(1)}k</div>
                <div className="bar-label">{barDays[i]}</div>
              </div>
            )
          })}
        </div>

        <div className="ai-result">
          <div className="ai-result-title">🤖 AI Market Recommendation</div>
          <div className="ai-result-body">
            {advLoading ? <span className="flex items-center gap-2"><Spinner /> Generating…</span> : advice}
          </div>
        </div>
      </div>
    </div>
  )
}
