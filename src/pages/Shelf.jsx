import { useState, useRef } from 'react'
import { callGrokJSON } from '../utils/grok'
import { Spinner, Alert, AIResult, NoAPIKeyBanner } from '../components/UI'


export default function ShelfPage({ t }) {
  const [produce, setProduce] = useState('Tomato')
  const [storage, setStorage] = useState('Room Temperature')
  const [imgData, setImgData] = useState(null)
  const [imgSrc,  setImgSrc]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [result,  setResult]  = useState(null)
  const [error,   setError]   = useState(null)
  const [over,    setOver]    = useState(false)
  const fileRef = useRef()

  const noKey = false;

  const handleFile = (file) => {
    if (!file) return
    const r = new FileReader()
    r.onload = e => { setImgSrc(e.target.result); setImgData(e.target.result.split(',')[1]) }
    r.readAsDataURL(file)
  }

  const analyze = async () => {
    setLoading(true); setResult(null); setError(null)

    const prompt = `You are a post-harvest storage expert for Tamil Nadu.
Produce: ${produce}
Storage condition: ${storage}
Ambient temperature: ~32°C (Tamil Nadu)
${imgData ? 'Analyze the uploaded image of harvested produce.' : 'No image — base on produce type and storage.'}

Return ONLY valid JSON:
{
  "freshness_score": 75,
  "shelf_life_days": 5,
  "cold_storage_days": 14,
  "status": "Good",
  "spoilage_risk": "Low",
  "tips": ["tip1", "tip2", "tip3", "tip4"],
  "recommendation": "Practical sell/store advice in 2 sentences"
}`

    try {
      const msgContent = imgData
        ? [{ type:'image', source:{ type:'base64', media_type:'image/jpeg', data:imgData } }, { type:'text', text:prompt }]
        : prompt
      const r = await callGrokJSON([{ role:'user', content: msgContent }],
        'You are a post-harvest expert. Respond ONLY with valid JSON.')
      setResult(r)
    } catch (err) {
      if (err.message === 'NO_API_KEY') setError('api_key')
      else setError(err.message || 'Analysis failed')
    }
    setLoading(false)
  }

  const riskBadge = (r) => r === 'High' ? 'badge-red' : r === 'Medium' ? 'badge-amber' : 'badge-green'
  const scoreColor = (s) => s > 65 ? 'var(--forest-mid)' : s > 40 ? 'var(--alert-amber)' : 'var(--alert-red)'

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>{t.shelfTitle}</h1>
        <p>{t.shelfSubtitle}</p>
      </div>

      {noKey && <NoAPIKeyBanner />}

      <div className="grid-2">
        {/* Input */}
        <div className="card">
          <div className="card-title">📷 Upload Produce Photo</div>

          <div className="form-group">
            <label className="form-label">Produce Type</label>
            <select className="form-input form-select" value={produce} onChange={e => setProduce(e.target.value)}>
              {['Tomato','Onion','Banana','Paddy (harvested)','Mango','Brinjal','Drumstick','Cauliflower'].map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Storage Condition</label>
            <select className="form-input form-select" value={storage} onChange={e => setStorage(e.target.value)}>
              {['Room Temperature (~32°C)','Cool Storage (15–20°C)','Cold Storage (4–8°C)','Cold Chain Transport'].map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div
            className={`upload-zone${over ? ' over' : ''}`}
            onClick={() => fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setOver(true) }}
            onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); handleFile(e.dataTransfer.files[0]) }}
          >
            <div className="upload-zone-icon">🍅</div>
            <div className="upload-zone-text">{imgSrc ? '✅ Image ready' : 'Upload harvested produce photo'}</div>
            <div className="upload-zone-hint">Clear, well-lit photo gives best results · JPG/PNG</div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={e => handleFile(e.target.files[0])} />
          </div>
          {imgSrc && <img src={imgSrc} alt="preview" className="img-preview" />}

          <div className="flex gap-3 mt-4">
            <button className="btn btn-primary" style={{ flex:3 }} onClick={() => analyze()} disabled={loading || noKey}>
              {loading ? <><Spinner /> Analyzing…</> : '🤖 Predict Shelf Life'}
            </button>
          </div>
        </div>

        {/* Result */}
        <div className="card">
          <div className="card-title">📊 Freshness Analysis</div>

          {error === 'api_key' && <NoAPIKeyBanner />}
          {error && error !== 'api_key' && <Alert type="danger">❌ {error}</Alert>}

          {!result && !loading && !error && (
            <div style={{ textAlign:'center', padding:'3rem', color:'var(--text-muted)' }}>
              <div style={{ fontSize:'3.5rem', marginBottom:'1rem' }}>📦</div>
              <div>Upload produce photo to begin analysis</div>
            </div>
          )}

          {loading && (
            <div style={{ textAlign:'center', padding:'3rem' }}>
              <Spinner large />
              <div style={{ marginTop:'1rem', color:'var(--text-muted)', fontSize:14 }}>Analyzing freshness…</div>
            </div>
          )}

          {result && !loading && (
            <div style={{ animation:'scaleIn 0.3s ease' }}>
              <div className="flex justify-between items-center mb-4">
                <div>
                  <div style={{ fontFamily:'Fraunces,serif', fontSize:'2.8rem', fontWeight:900, color:scoreColor(result.freshness_score), lineHeight:1 }}>
                    {result.freshness_score}%
                  </div>
                  <div className="text-xs text-muted mt-1">Freshness Score</div>
                </div>
                <div className="flex-col items-end gap-2">
                  <span className={`badge ${riskBadge(result.spoilage_risk)}`}>Spoilage: {result.spoilage_risk}</span>
                  <span className="badge badge-gray">{result.status}</span>
                </div>
              </div>

              <div className="shelf-bar mb-1">
                <div className="shelf-needle" style={{ left: `${result.freshness_score}%` }} />
              </div>
              <div className="shelf-labels"><span>Spoiled</span><span>Sell Now</span><span>Fresh</span></div>

              <div className="grid-2 mt-4 mb-4">
                <div style={{ background:'#FFFBEB', border:'1px solid #FDE68A', borderRadius:'var(--radius-sm)', padding:'12px', textAlign:'center' }}>
                  <div style={{ fontFamily:'Fraunces,serif', fontSize:'1.8rem', fontWeight:700, color:'var(--alert-amber)' }}>
                    {result.shelf_life_days}d
                  </div>
                  <div className="text-xs text-muted">Room temp</div>
                </div>
                <div style={{ background:'#F0FDF4', border:'1px solid #BBF7D0', borderRadius:'var(--radius-sm)', padding:'12px', textAlign:'center' }}>
                  <div style={{ fontFamily:'Fraunces,serif', fontSize:'1.8rem', fontWeight:700, color:'var(--forest-mid)' }}>
                    {result.cold_storage_days}d
                  </div>
                  <div className="text-xs text-muted">Cold storage</div>
                </div>
              </div>

              <AIResult title="Recommendation">
                {result.recommendation}
              </AIResult>

              <div className="mt-3">
                <div className="font-bold text-sm mb-2">💡 Storage Tips</div>
                {result.tips?.map((tip, i) => (
                  <div key={i} style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:4, display:'flex', gap:6 }}>
                    <span style={{ flexShrink:0 }}>•</span><span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cold storage */}
      <div className="card mt-4">
        <div className="card-title">🧊 Nearby Cold Storage & Logistics</div>
        <div className="grid-3">
          {[
            { icon:'🧊', name:'Trichy Cold Storage Co.', loc:'3.2 km · 50T capacity · ₹4/kg/month', badge:'badge-green', bt:'Available' },
            { icon:'🚚', name:'Kumar Reefer Transport', loc:'1.8 km · Insulated van · ₹1,200/trip', badge:'badge-green', bt:'Today' },
            { icon:'🏪', name:'TN Agri Cold Hub (Govt)', loc:'7.5 km · Subsidized rates · Limited space', badge:'badge-amber', bt:'Limited' },
          ].map((s, i) => (
            <div key={i} className="buyer-card">
              <div className="flex gap-3 items-center">
                <span style={{ fontSize:'1.5rem' }}>{s.icon}</span>
                <div style={{ flex:1 }}>
                  <div className="font-bold text-sm">{s.name}</div>
                  <div className="text-xs text-muted mt-1">📍 {s.loc}</div>
                  <span className={`badge ${s.badge} mt-2`} style={{ display:'inline-flex', marginTop:6 }}>{s.bt}</span>
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button className="btn btn-primary btn-sm" style={{ flex:1 }} onClick={() => alert(`Booking request sent to ${s.name}!`)}>Book</button>
                <button className="btn btn-ghost btn-sm">📞</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
