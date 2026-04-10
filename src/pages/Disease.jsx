import { useState, useRef } from 'react'
import { callGrokJSON } from '../utils/grok'
import { predictDiseaseWithHuggingFace } from '../utils/huggingface'
import { Spinner, Alert, NoAPIKeyBanner } from '../components/UI'

// ── Image-based Diagnosis Details (Grok formats the Hugging Face prediction) ──
async function getDiseaseDetailsFromGrok(diseaseName, confidencePct, crop, symptoms) {
  const system = `You are an expert agricultural plant pathologist.
Always respond ONLY with a single valid JSON object. No markdown, no explanation outside JSON.`

  const prompt = `A diagnostic classification model has analyzed an image of a ${crop} crop with the following farmer symptoms: "${symptoms || 'None'}".
The classification model definitively concluded the condition is: ${diseaseName}.

Generate exactly this JSON containing the full treatment context specific to this diagnosis:
{
  "disease_name": "${diseaseName.replace(/_/g, ' ')}",
  "severity": "Mild/Moderate/Severe/None",
  "cause": "Specific pathogen and what causes it",
  "treatment": ["Practical Step 1", "Actionable Step 2", "Step 3", "Step 4"],
  "pesticide": "Specific product, dosage and frequency. If healthy say 'None'",
  "prevention": "Key prevention for future seasons",
  "urgency": "Immediate/Within 3 days/Within a week/No action needed",
  "economic_impact": "Estimated yield loss if untreated",
  "eco_tip": "Eco-friendly organic alternative"
}`

  const r = await callGrokJSON([{ role: 'user', content: prompt }], system)
  return { ...r, source: 'huggingface', confidence_pct: confidencePct }
}

// ── Text-only Diagnosis (Fallback if user purely describes symptoms without image) ──
async function detectWithGrok(crop, symptoms) {
  const system = `You are an expert agricultural plant pathologist for Tamil Nadu crops.
Always respond ONLY with a single valid JSON object. No markdown, no explanation outside JSON.`

  const prompt = `Diagnose this crop purely based on symptoms without an image.
Crop: ${crop}
Symptoms described by farmer: ${symptoms || 'No description provided'}

Return exactly this JSON:
{
  "disease_name": "Full scientific and common name",
  "confidence_pct": <number 50-80>,
  "severity": "Mild/Moderate/Severe/None",
  "cause": "Pathogen type and triggering conditions",
  "treatment": ["Step 1", "Step 2", "Step 3", "Step 4"],
  "pesticide": "Specific product, dosage and frequency",
  "prevention": "Key prevention for future seasons",
  "urgency": "Immediate/Within 3 days/Within a week/No action needed",
  "economic_impact": "Estimated yield loss if untreated",
  "eco_tip": "Eco-friendly organic alternative"
}`

  const r = await callGrokJSON([{ role: 'user', content: prompt }], system)
  return { ...r, source: 'grok' }
}

export default function DiseasePage({ t }) {
  const [crop, setCrop]                 = useState('tomato')
  const [symptoms, setSymptoms]         = useState('')
  const [imgFile, setImgFile]           = useState(null)
  const [imgSrc, setImgSrc]             = useState(null)
  const [loading, setLoading]           = useState(false)
  const [result, setResult]             = useState(null)
  const [error, setError]               = useState(null)
  const [over, setOver]                 = useState(false)
  const fileRef = useRef()

  const noGrokKey = false; // Add HF logic handling

  const handleFile = (file) => {
    if (!file) return
    setImgFile(file)
    const reader = new FileReader()
    reader.onload = (e) => {
      setImgSrc(e.target.result)
    }
    reader.readAsDataURL(file)
  }

  const removeImage = () => { setImgFile(null); setImgSrc(null) }

  const analyze = async () => {
    if (!imgFile && !symptoms) {
      setError('Please upload a plant photo or describe symptoms before analyzing.')
      return
    }

    setLoading(true); setResult(null); setError(null)

    try {
      if (imgFile) {
        // ── 1. True Image Classification via Hugging Face API ──
        const hfPrediction = await predictDiseaseWithHuggingFace(imgFile)
        
        // ── 2. Pass Prediction to Grok to format nice treatment JSON ──
        const r = await getDiseaseDetailsFromGrok(hfPrediction.diseaseName, hfPrediction.confidencePct, crop, symptoms)
        setResult(r)
      } else {
        // ── Pure text prediction via Grok ──
        const r = await detectWithGrok(crop, symptoms)
        setResult(r)
      }
    } catch (err) {
      if (err.message === 'NO_API_KEY') {
        setError('Missing HuggingFace or Grok API Keys in .env')
      } else {
        console.error("Analysis Error:", err);
        setError(err.message || "Failed to analyze.");
      }
    }
    setLoading(false)
  }

  const sevColor = (s) => s === 'Severe' ? 'badge-red' : s === 'Moderate' ? 'badge-amber' : s === 'None' ? 'badge-gray' : 'badge-green'
  const urgColor = (u) => u === 'Immediate' ? 'badge-red' : u?.includes('3 days') ? 'badge-amber' : u === 'No action needed' ? 'badge-gray' : 'badge-blue'
  const isHealthy = (r) => r?.disease_name?.toLowerCase().includes('healthy') || r?.severity === 'None'

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>{t?.diseaseTitle || 'Plant Disease Detection'}</h1>
        <p>{t?.diseaseSubtitle || 'Upload a photo of your plant for AI-powered disease diagnosis and treatment advice'}</p>
      </div>

      <div className="grid-2">
        {/* ── INPUT PANEL ── */}
        <div className="card">
          <div className="card-title">📷 {t?.uploadLeaf || 'Upload Plant Photo'}</div>

          {/* Crop selector */}
          <div className="form-group">
            <label className="form-label">{t?.cropType || 'Crop Type'}</label>
            <select className="form-input form-select" value={crop} onChange={e => setCrop(e.target.value)}>
              {[
                ['tomato',    'Tomato / தக்காளி'],
                ['paddy',     'Paddy / நெல்'],
                ['onion',     'Onion / வெங்காயம்'],
                ['banana',    'Banana / வாழை'],
                ['groundnut', 'Groundnut / நிலக்கடலை'],
                ['sugarcane', 'Sugarcane / கரும்பு'],
                ['cotton',    'Cotton / பருத்தி'],
                ['brinjal',   'Brinjal / கத்திரிக்காய்'],
                ['potato',    'Potato / உருளைக்கிழங்கு'],
                ['pepper',    'Pepper / மிளகு'],
              ].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          {/* Symptoms textarea */}
          <div className="form-group">
            <label className="form-label">{t?.symptoms || 'Describe Symptoms (Optional)'}</label>
            <textarea
              className="form-input" rows={3} value={symptoms}
              onChange={e => setSymptoms(e.target.value)}
              placeholder="e.g., yellow spots on leaves, wilting, black patches, white powder…"
            />
          </div>

          {/* Drop-zone */}
          <div
            className={`upload-zone${over ? ' over' : ''}`}
            onClick={() => fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setOver(true) }}
            onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); handleFile(e.dataTransfer.files[0]) }}
          >
            <div className="upload-zone-icon">{imgSrc ? '✅' : '📷'}</div>
            <div className="upload-zone-text">
              {imgSrc ? 'Photo ready — click to change' : 'Click or drag-and-drop plant photo'}
            </div>
            <div className="upload-zone-hint">JPG / PNG · Well-lit close-up of leaf gives best results</div>
            <input
              ref={fileRef} type="file" accept="image/*"
              style={{ display: 'none' }}
              onChange={e => handleFile(e.target.files[0])}
            />
          </div>

          {imgSrc && (
            <div style={{ position: 'relative', marginTop: '0.75rem' }}>
              <img src={imgSrc} alt="Plant photo preview" className="img-preview" />
              <button
                onClick={removeImage}
                style={{
                  position: 'absolute', top: 8, right: 8,
                  background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%',
                  width: 28, height: 28, color: '#fff', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                }}
              >✕</button>
            </div>
          )}

          <div className="flex gap-3 mt-4">
            <button
              className="btn btn-primary" style={{ flex: 1 }}
              onClick={() => analyze()}
              disabled={loading || noGrokKey}
            >
              {loading ? <><Spinner /> AI Scanning…</> : '🔍 Identify Disease'}
            </button>
          </div>

          {noGrokKey && <NoAPIKeyBanner />}
        </div>

        {/* ── RESULT PANEL ── */}
        <div className="card">
          <div className="card-title">🧪 {t?.diagnosisResults || 'Diagnosis Results'}</div>

          {error === 'Missing HuggingFace or Grok API Keys in .env' && <NoAPIKeyBanner />}
          {error && error !== 'Missing HuggingFace or Grok API Keys in .env' && <Alert type="danger">❌ {error}</Alert>}

          {!result && !loading && !error && (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>🌿</div>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Upload a plant photo to begin</div>
              <div style={{ fontSize: 13 }}>AI will diagnose diseases and recommend treatment</div>
            </div>
          )}

          {loading && (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <Spinner large />
              <div style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: 14 }}>
                 🔬 HuggingFace is identifying the disease…
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Please wait a moment
              </div>
            </div>
          )}

          {result && !loading && (
            <div style={{ animation: 'scaleIn 0.3s ease' }}>
              {/* Source / confidence badges */}
              <div className="flex gap-2 mb-3 flex-wrap">
                {result.source === 'huggingface'   && <span className="badge badge-purple">🔬 HuggingFace Vision</span>}
                {result.source === 'grok'          && <span className="badge badge-sky">✨ Grok AI</span>}
                {result.source === 'demo'          && <span className="badge badge-gray">📋 Demo Result</span>}
                {result.confidence_pct != null && (
                  <span className="badge badge-blue">{result.confidence_pct}% confidence</span>
                )}
              </div>

              {/* Disease name & severity */}
              <div className="flex justify-between items-start gap-3 mb-4">
                <div>
                  <div style={{ fontFamily: 'Fraunces,serif', fontSize: '1.1rem', fontWeight: 700, lineHeight: 1.3 }}>
                    {isHealthy(result) ? '✅ ' : '🦠 '}{result.disease_name}
                  </div>
                  <div className="text-xs text-muted mt-1">{result.cause}</div>
                </div>
                <div className="flex gap-2" style={{ flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <span className={`badge ${sevColor(result.severity)}`}>{result.severity}</span>
                  <span className={`badge ${urgColor(result.urgency)}`}>⏰ {result.urgency}</span>
                </div>
              </div>

              {/* Economic impact */}
              {!isHealthy(result) && result.economic_impact && (
                <div style={{ background: '#FEF9C3', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: '1rem', fontSize: 13, color: '#78350F' }}>
                  📊 <strong>Economic Impact:</strong> {result.economic_impact}
                </div>
              )}

              {/* Healthy message */}
              {isHealthy(result) && (
                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 'var(--radius-sm)', padding: '12px 14px', marginBottom: '1rem', fontSize: 13, color: '#14532D' }}>
                  🎉 <strong>Great news!</strong> Your plant appears healthy. Continue your current care routine.
                </div>
              )}

              {/* Treatment plan */}
              {!isHealthy(result) && result.treatment?.length > 0 && (
                <>
                  <div className="font-bold text-sm mb-2" style={{ color: 'var(--forest)' }}>💊 Treatment Plan</div>
                  {result.treatment.map((s, i) => (
                    <div key={i} className="flex gap-3 items-start mb-2" style={{ fontSize: 13.5 }}>
                      <span style={{ background: 'var(--forest-mid)', color: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
                        {i + 1}
                      </span>
                      <span>{s}</span>
                    </div>
                  ))}
                </>
              )}

              {/* Pesticide */}
              {!isHealthy(result) && result.pesticide && (
                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginTop: '0.75rem', fontSize: 13 }}>
                  🧪 <strong style={{ color: 'var(--forest)' }}>Pesticide / Treatment:</strong> {result.pesticide}
                </div>
              )}

              {/* Prevention */}
              {result.prevention && (
                <div className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  🛡️ <strong>Prevention:</strong> {result.prevention}
                </div>
              )}

              {/* Eco tip */}
              <div style={{ marginTop: '0.75rem', fontSize: 12, color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                🌍 <em>{result.eco_tip || 'Eco Tip: Prefer organic solutions where possible. Avoid overuse of chemical pesticides.'}</em>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
