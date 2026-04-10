import { useState } from 'react'
import { callGrok } from '../utils/grok'
import { Spinner } from '../components/UI'
import { Wheat, CloudRain, MapPin, Sprout, TrendingUp } from 'lucide-react'

const SOIL_TYPES = ['Red Soil', 'Black Soil (Regur)', 'Alluvial Soil', 'Laterite Soil', 'Sandy Loam', 'Clay Loam', 'Saline Soil']
const SEASONS = ['Kharif (Jun–Oct)', 'Rabi (Nov–Mar)', 'Zaid (Apr–Jun)', 'Year-round']
const DISTRICTS = [
  'Tiruchirappalli', 'Thanjavur', 'Madurai', 'Coimbatore', 'Salem',
  'Erode', 'Dindigul', 'Karur', 'Pudukkottai', 'Sivaganga',
  'Tirunelveli', 'Kanyakumari', 'Krishnagiri', 'Dharmapuri', 'Cuddalore'
]

export default function CropRecommendation({ t, location }) {
  const [soil, setSoil] = useState('Red Soil')
  const [season, setSeason] = useState('Kharif (Jun–Oct)')
  const [district, setDistrict] = useState(location?.name || 'Tiruchirappalli')
  const [rainfall, setRainfall] = useState('800')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  const getRecommendations = async () => {
    setLoading(true); setError(null); setResults(null)
    const prompt = `You are an agricultural expert for Tamil Nadu, India.
A farmer from ${district} district has:
- Soil type: ${soil}
- Season: ${season}
- Average annual rainfall: ${rainfall}mm

Recommend the top 5 best crops to grow. For each crop return:
1. Crop name
2. Expected yield per acre (in quintals)
3. Estimated market price range (₹ per quintal)
4. Why it's good for these conditions (1 sentence)
5. Key tip for maximizing yield (1 sentence)

Return ONLY valid JSON array:
[
  {
    "crop": "Paddy",
    "yield_per_acre": "18-22 quintals",
    "price_range": "₹2,000-2,400/qt",
    "reason": "Well suited for red soil with adequate rainfall",
    "tip": "Use SRI method for 20% higher yield"
  }
]`

    try {
      const response = await callGrok(
        [{ role: 'user', content: prompt }],
        'You are an agricultural crop recommendation expert for Tamil Nadu. Respond ONLY with valid JSON array.',
        600
      )
      // Parse JSON from response
      const jsonStr = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      const parsed = JSON.parse(jsonStr)
      setResults(parsed)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Failed to get recommendations')
    }
    setLoading(false)
  }

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>{t?.cropRec || 'Crop Recommendation'}</h1>
        <p>{t?.cropRecSubtitle || 'AI-powered crop suggestions based on your soil, season, and location'}</p>
      </div>

      <div className="grid-2 mb-4">
        {/* Input Card */}
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Sprout size={16} /> Farm Conditions
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              Soil Type
            </label>
            <select className="form-input form-select" value={soil} onChange={e => setSoil(e.target.value)}>
              {SOIL_TYPES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              Season
            </label>
            <select className="form-input form-select" value={season} onChange={e => setSeason(e.target.value)}>
              {SEASONS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={13} /> District
            </label>
            <select className="form-input form-select" value={district} onChange={e => setDistrict(e.target.value)}>
              {DISTRICTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CloudRain size={13} /> Average Rainfall (mm/year)
            </label>
            <input className="form-input" type="number" placeholder="e.g. 800" value={rainfall} onChange={e => setRainfall(e.target.value)} min={0} />
          </div>

          <button className="btn btn-primary btn-full mt-2" onClick={getRecommendations} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
            {loading ? <><Spinner /> Analyzing...</> : <><Wheat size={15} /> Get Crop Recommendations</>}
          </button>
        </div>

        {/* Results Card */}
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <TrendingUp size={16} /> Recommendations
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          {!results && !loading && !error && (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <Wheat size={40} strokeWidth={1} style={{ marginBottom: 12 }} />
              <div>Fill in your farm conditions and click "Get Crop Recommendations"</div>
            </div>
          )}

          {loading && (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <Spinner large />
              <div className="text-muted mt-2">AI is analyzing best crops for your conditions...</div>
            </div>
          )}

          {results && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {results.map((crop, i) => (
                <div key={i} style={{
                  background: 'var(--bg)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '14px 16px',
                  borderLeft: i === 0 ? '4px solid var(--leaf)' : '4px solid var(--border)',
                }}>
                  <div className="flex justify-between items-center">
                    <div className="font-bold" style={{ fontSize: 14 }}>
                      {i === 0 && <span style={{ color: 'var(--leaf)', marginRight: 4 }}>★</span>}
                      {crop.crop}
                    </div>
                    <span className="badge badge-green" style={{ fontSize: 11 }}>{crop.yield_per_acre}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--forest-mid)', fontWeight: 600, marginTop: 4 }}>
                    {crop.price_range}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.5 }}>
                    {crop.reason}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, fontStyle: 'italic' }}>
                    Tip: {crop.tip}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
