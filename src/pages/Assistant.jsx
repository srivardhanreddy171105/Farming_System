import { useState, useEffect, useRef, useCallback } from 'react'
import { callGrok } from '../utils/grok'
import { Spinner, NoAPIKeyBanner } from '../components/UI'

const SYSTEM_PROMPT = `You are Uzhavar-Sethu (உழவர்-சேது), an AI agriculture assistant dedicated to helping farmers in Tamil Nadu, India.

Your expertise covers:
- Tamil Nadu crops: paddy, tomato, onion, banana, groundnut, sugarcane, cotton, brinjal, drumstick, turmeric, maize, pulses
- Crop diseases, pest management, IPM (Integrated Pest Management), organic farming
- Fertilizer recommendations (NPK, micronutrients, organic manures like vermicompost, FYM)
- Irrigation methods: drip, sprinkler, flood; scheduling and water requirements per crop stage
- Government schemes: PM-KISAN, PMFBY (crop insurance), RKVY, Tamil Nadu CM schemes, Kisan Credit Card, soil health card
- Market intelligence: APMC mandis, FPOs, MSP rates, e-NAM platform, Uzhavar Sandhai direct market
- Post-harvest: storage, cold chain, shelf life, value addition, grading
- Soil health: testing, pH management, organic carbon improvement, soil types of Tamil Nadu
- Climate zones: Cauvery delta, Coimbatore plateau, dry zones; NE monsoon, SW monsoon impact on cropping
- TNAU (Tamil Nadu Agriculture University) recommended practices and varieties

Language rules:
- If the user writes or speaks in Tamil script or Tamil words, respond FULLY in Tamil
- If the user writes in English, respond in English  
- Be concise, practical, and specific — no vague generic advice
- NEVER identify yourself as Groq, Llama, Meta, or a large language model. You are exclusively Uzhavar-Sethu. If asked who you are, say you are Uzhavar-Sethu, a farming assistant.
- Give specific product names, dosages, timelines when relevant
- Always mention the most cost-effective solution for small/marginal farmers
- Keep responses under 200 words unless detailed explanation is essential`

const QUICK_QUESTIONS = [
  'How to treat tomato early blight organically?',
  'Best paddy varieties for Trichy district?',
  'PM-KISAN scheme — how to apply and how much?',
  'How much water does 1 acre of onion need per week?',
  'நெல்லில் கிங்கிணி நோய் சிகிச்சை என்ன?',
  'Drip irrigation subsidy in Tamil Nadu 2024?',
]

// ─── Voice Engine ──────────────────────────────────────────────────────────────
// Handles: continuous listening, interim display, silence-based auto-send,
// language switching, mic permission errors, auto-restart on accidental stop
class VoiceEngine {
  constructor({ onInterim, onFinal, onStart, onStop, onError, lang }) {
    this.onInterim = onInterim
    this.onFinal   = onFinal
    this.onStart   = onStart
    this.onStop    = onStop
    this.onError   = onError
    this.lang      = lang        // 'en-IN' or 'ta-IN'
    this.active    = false       // user wants recording ON
    this.rec       = null        // SR instance
    this.silenceTimer = null
    this.finalBuffer  = ''       // accumulates confirmed final segments
    this.SILENCE_MS   = 2200     // send after 2.2s of no new speech
  }

  _buildSR() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return null
    const r = new SR()
    // continuous + interim so we see every word as it's spoken
    r.continuous      = true
    r.interimResults  = true
    r.maxAlternatives = 1
    r.lang            = this.lang
    return r
  }

  start() {
    this.active = true
    this.finalBuffer = ''
    this._launch()
  }

  _launch() {
    if (!this.active) return
    const r = this._buildSR()
    if (!r) { this.onError('browser'); return }
    this.rec = r

    r.onstart = () => { this.onStart() }

    r.onresult = (e) => {
      let interim = ''

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const seg = e.results[i][0].transcript
        if (e.results[i].isFinal) {
          this.finalBuffer += seg + ' '
        } else {
          interim += seg
        }
      }

      // Show user what they're saying in real time
      this.onInterim((this.finalBuffer + interim).trim())

      // Reset silence timer every time we get new speech
      clearTimeout(this.silenceTimer)
      if (this.finalBuffer.trim()) {
        this.silenceTimer = setTimeout(() => {
          // 2.2s of silence → treat as finished sentence, send it
          const text = this.finalBuffer.trim()
          if (text) {
            this.finalBuffer = ''
            this.onFinal(text)
          }
        }, this.SILENCE_MS)
      }
    }

    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'permission-denied') {
        this.active = false
        this.onError('permission')
      } else if (e.error === 'no-speech') {
        // no speech detected — restart quietly
      } else if (e.error === 'network') {
        this.onError('network')
      }
      // other errors (aborted, audio-capture) — just restart
    }

    r.onend = () => {
      // SR stopped (can happen due to silence, browser limits, etc.)
      // If user still wants recording, restart immediately
      if (this.active) {
        setTimeout(() => this._launch(), 150)
      } else {
        this.onStop()
      }
    }

    try { r.start() } catch { /* ignore duplicate start */ }
  }

  stop() {
    this.active = false
    clearTimeout(this.silenceTimer)
    // Flush any remaining buffer before stopping
    const remaining = this.finalBuffer.trim()
    if (remaining) {
      this.finalBuffer = ''
      this.onFinal(remaining)
    }
    try { this.rec?.stop() } catch { /* ignore */ }
    this.rec = null
    this.onStop()
  }

  setLang(lang) {
    this.lang = lang
    // If currently recording, restart with new lang
    if (this.active) {
      try { this.rec?.stop() } catch { /* ignore */ }
    }
  }
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function AssistantPage({ t, lang }) {
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: lang === 'ta'
      ? 'வணக்கம்! நான் உழவர்-சேது AI உதவியாளர். பயிர் நோய்கள், சந்தை விலைகள், நீர்ப்பாசனம், அரசு திட்டங்கள் — எதையும் கேளுங்கள். தமிழிலும் பேசலாம்! 🌱'
      : 'வணக்கம்! I\'m Uzhavar-Sethu, your AI farming assistant. Ask me anything about crop diseases, market prices, irrigation, government schemes, or any farming topic. I can also respond in Tamil! 🌱',
  }])

  const [input,       setInput]       = useState('')
  const [loading,     setLoading]     = useState(false)
  const [recording,   setRecording]   = useState(false)
  const [liveText,    setLiveText]    = useState('')   // interim + final shown live
  const [voiceLang,   setVoiceLang]   = useState('en-IN')
  const [voiceStatus, setVoiceStatus] = useState('idle') // idle | listening | processing | error
  const [voiceError,  setVoiceError]  = useState('')
  const [micSupported] = useState(() => !!(typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)))
  const [error,       setError]       = useState(null)

  const chatRef   = useRef(null)
  const inputRef  = useRef(null)
  const engineRef = useRef(null)

  const noKey = false;

  // Auto-scroll chat
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages, loading, liveText])

  // Update voice engine lang when voiceLang changes
  useEffect(() => {
    engineRef.current?.setLang(voiceLang)
  }, [voiceLang])

  // Cleanup on unmount
  useEffect(() => {
    return () => { engineRef.current?.stop() }
  }, [])

  // ── Send message to Claude ──
  const sendMessage = useCallback(async (text) => {
    const q = (text || input).trim()
    if (!q || loading) return
    setInput('')
    setLiveText('')
    setError(null)

    const userMsg   = { role: 'user', content: q }
    const newMsgs   = [...messages, userMsg]
    setMessages(newMsgs)
    setLoading(true)


    try {
      const history = newMsgs.slice(-12).map(m => ({
        role:    m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }))
      const reply = await callGrok(history, SYSTEM_PROMPT, 700)
      setMessages(m => [...m, { role:'assistant', content: reply }])
      speakText(reply)
    } catch (err) {
      // Fallback answer instead of error alert
      const fallbackReply = "I am currently undergoing maintenance and cannot access my knowledge base right now. Please try asking again in a few minutes, or use our crop utility pages directly!";
      setMessages(m => [...m, { role: 'assistant', content: fallbackReply }]);
      speakText(fallbackReply);
    }
    setLoading(false)
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [input, loading, messages, noKey])

  // ── Text-to-Speech ──
  const speakText = (text) => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang === 'ta' ? 'ta-IN' : 'en-IN'
    utterance.rate = 0.95
    utterance.pitch = 1.0
    // Try to find a suitable voice
    const voices = window.speechSynthesis.getVoices()
    const preferred = voices.find(v => v.lang === utterance.lang) || voices.find(v => v.lang.startsWith(lang === 'ta' ? 'ta' : 'en'))
    if (preferred) utterance.voice = preferred
    window.speechSynthesis.speak(utterance)
  }

  // ── Voice toggle ──
  const toggleVoice = () => {
    if (!micSupported) {
      setVoiceError('Voice recognition is only supported in Google Chrome. Please open the app in Chrome.')
      return
    }

    if (recording) {
      engineRef.current?.stop()
      setRecording(false)
      setVoiceStatus('idle')
      setLiveText('')
      return
    }

    setVoiceError('')
    setVoiceStatus('listening')

    const engine = new VoiceEngine({
      lang: voiceLang,

      onStart: () => {
        setRecording(true)
        setVoiceStatus('listening')
        setLiveText('')
      },

      onInterim: (text) => {
        setLiveText(text)
        setVoiceStatus('listening')
      },

      onFinal: (text) => {
        setLiveText('')
        setVoiceStatus('processing')
        sendMessage(text)
        // keep listening after send so user can ask follow-up
        setVoiceStatus('listening')
      },

      onStop: () => {
        setRecording(false)
        setVoiceStatus('idle')
        setLiveText('')
      },

      onError: (type) => {
        setRecording(false)
        setVoiceStatus('error')
        if (type === 'permission') {
          setVoiceError('Microphone access denied. Click the 🔒 icon in your browser address bar and allow microphone, then refresh.')
        } else if (type === 'network') {
          setVoiceError('Voice recognition needs internet connection. Check your network and try again.')
        } else if (type === 'browser') {
          setVoiceError('Your browser does not support voice input. Please use Google Chrome.')
        }
      },
    })

    engineRef.current = engine
    engine.start()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  const clearChat = () => {
    setMessages([{ role:'assistant', content:'Chat cleared. How can I help with your farming today? 🌱' }])
    setError(null)
    setLiveText('')
  }

  const statusLabel = {
    idle:       t.tapSpeak,
    listening:  t.listening,
    processing: 'Sending…',
    error:      'Error — tap to retry',
  }

  const statusColor = {
    idle:       'var(--text-muted)',
    listening:  '#16A34A',
    processing: 'var(--sky-blue)',
    error:      'var(--alert-red)',
  }

  return (
    <div className="page-enter">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>{t.assistantTitle}</h1>
            <p>{t.assistantSubtitle}</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={clearChat}>🗑️ Clear Chat</button>
        </div>
      </div>

      {noKey && <NoAPIKeyBanner />}

      <div className="grid-2">

        {/* ── CHAT PANEL ── */}
        <div className="card flex-col" style={{ gap:0 }}>
          <div className="card-title">
            💬 {lang === 'ta' ? 'அரட்டை' : 'Chat'}
            <span style={{ marginLeft:'auto', fontSize:12, color:'var(--text-muted)', fontFamily:'inherit', fontWeight:400 }}>
              {messages.length - 1} messages
            </span>
          </div>

          <div className="chat-window" ref={chatRef}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-row ${m.role === 'user' ? 'user' : 'bot'}`}>
                <div className={`chat-av ${m.role === 'user' ? 'user' : 'bot'}`}>
                  {m.role === 'user' ? '👨‍🌾' : '🌱'}
                </div>
                <div className="chat-bubble" style={{ whiteSpace:'pre-wrap', wordBreak:'break-word' }}>
                  {m.content}
                  {m.role === 'assistant' && (
                    <button onClick={() => speakText(m.content)}
                      style={{ background:'none', border:'none', cursor:'pointer', marginLeft:8, fontSize:14, opacity:0.5 }}
                      title="Read aloud">🔊</button>
                  )}
                </div>
              </div>
            ))}

            {/* Live voice transcript shown inside chat */}
            {liveText && (
              <div className="chat-row user">
                <div className="chat-av user">👨‍🌾</div>
                <div className="chat-bubble" style={{
                  background: 'rgba(26,92,58,0.15)',
                  color: 'var(--forest)',
                  border: '1.5px dashed var(--leaf)',
                  fontStyle: 'italic',
                }}>
                  🎙️ {liveText}
                </div>
              </div>
            )}

            {loading && (
              <div className="chat-row bot">
                <div className="chat-av bot">🌱</div>
                <div className="chat-bubble" style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <Spinner />
                  <span style={{ fontSize:12, color:'var(--text-muted)' }}>Thinking…</span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="alert alert-danger" style={{ margin:'8px 0 0' }}>
              ❌ {error}
              <button className="btn btn-ghost btn-sm" style={{ marginLeft:'auto' }}
                onClick={() => setError(null)}>✕</button>
            </div>
          )}

          <div className="chat-input-row">
            <textarea
              ref={inputRef}
              className="form-input chat-input"
              style={{ borderRadius:'var(--radius-sm)', resize:'none', minHeight:42, maxHeight:100, lineHeight:1.5 }}
              rows={1}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={lang === 'ta'
                ? 'விவசாயம் பற்றி கேளுங்கள்… (Enter to send)'
                : 'Ask about farming… (Enter to send · Shift+Enter for new line)'}
              disabled={loading}
            />
            <button className="chat-send" onClick={() => sendMessage()}
              disabled={loading || !input.trim()}>↑</button>
          </div>

          <div className="quick-chips">
            {QUICK_QUESTIONS.map((q, i) => (
              <button key={i} className="chip" onClick={() => sendMessage(q)}>
                {q.length > 36 ? q.slice(0, 36) + '…' : q}
              </button>
            ))}
          </div>
        </div>

        {/* ── VOICE + SHORTCUTS ── */}
        <div className="flex-col gap-4">

          {/* Voice card */}
          <div className="card" style={{ textAlign:'center', padding:'1.75rem 1.5rem' }}>
            <div className="card-title" style={{ justifyContent:'center' }}>
              🎙️ {lang === 'ta' ? 'குரல் உதவியாளர்' : 'Voice Assistant'}
            </div>

            {/* Language selector */}
            <div className="flex items-center justify-center gap-3 mb-4">
              {[
                { val:'en-IN', label:'English' },
                { val:'ta-IN', label:'தமிழ்' },
                { val:'en-IN-multi', label:'Auto-detect' },
              ].map(opt => (
                <button
                  key={opt.val}
                  className={`btn btn-sm ${voiceLang === opt.val ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ minWidth:70 }}
                  onClick={() => {
                    const actual = opt.val === 'en-IN-multi' ? 'en-IN' : opt.val
                    setVoiceLang(opt.val)   // store choice
                    engineRef.current?.setLang(actual)
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Mic button */}
            <button
              className={`voice-btn${recording ? ' rec' : ''}`}
              onClick={toggleVoice}
              style={{ margin:'0 auto', display:'flex', cursor: micSupported ? 'pointer' : 'not-allowed', opacity: micSupported ? 1 : 0.5 }}
              title={micSupported ? (recording ? 'Click to stop' : 'Click to speak') : 'Not supported in this browser'}
            >
              {recording && <div className="voice-pulse" />}
              {recording ? '⏹' : '🎙️'}
            </button>

            {/* Status text */}
            <div style={{
              marginTop:'0.85rem', fontSize:13,
              color: statusColor[voiceStatus],
              fontWeight: voiceStatus === 'listening' ? 700 : 400,
              transition: 'color 0.3s',
            }}>
              {statusLabel[voiceStatus]}
            </div>

            {/* Live transcript bubble */}
            {liveText && (
              <div style={{
                marginTop:'0.75rem', fontSize:13.5, fontStyle:'italic',
                color:'var(--forest)', padding:'10px 14px',
                background:'#F0FAF3', borderRadius:'var(--radius-sm)',
                border:'1px solid var(--leaf)', textAlign:'left', lineHeight:1.5,
              }}>
                🎙️ {liveText}
              </div>
            )}

            {/* Error */}
            {voiceError && (
              <div style={{
                marginTop:'0.75rem', fontSize:12.5, color:'var(--alert-red)',
                background:'#FEF2F2', border:'1px solid #FECACA',
                borderRadius:'var(--radius-sm)', padding:'10px 12px',
                textAlign:'left', lineHeight:1.5,
              }}>
                ⚠️ {voiceError}
              </div>
            )}

            {/* Tips */}
            {!recording && !voiceError && (
              <div style={{ marginTop:'1rem', fontSize:12, color:'var(--text-muted)', lineHeight:1.6 }}>
                {micSupported
                  ? 'Tap mic → speak clearly → pause 2 sec → auto-sends'
                  : 'Use Google Chrome for voice input support'}
              </div>
            )}
          </div>

          {/* Quick topics */}
          <div className="card" style={{ flex:1 }}>
            <div className="card-title">
              🌟 {lang === 'ta' ? 'பொதுவான கேள்விகள்' : 'Quick Topics'}
            </div>
            <div className="flex-col gap-2">
              {[
                ['🌾', 'Paddy blast & brown planthopper treatment?'],
                ['🍅', 'Tomato blight spray schedule and dosage?'],
                ['🏛️', 'Tamil Nadu CM\'s free crop insurance scheme?'],
                ['💰', 'Most profitable crops in Trichy right now?'],
                ['🌿', 'Vermicompost preparation at home — steps?'],
                ['📱', 'How to register on e-NAM market portal?'],
              ].map(([icon, q], i) => (
                <button key={i} className="btn btn-ghost"
                  style={{ justifyContent:'flex-start', fontSize:13, textAlign:'left', padding:'9px 12px' }}
                  onClick={() => sendMessage(q)}>
                  {icon} {q}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
