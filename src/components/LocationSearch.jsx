import { useState, useRef, useEffect } from 'react'
import { searchLocations } from '../utils/weather'
import { Spinner } from './UI'

export default function LocationSearch({ current, onSelect, t }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const timerRef = useRef(null)
  const wrapRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleInput = (e) => {
    const val = e.target.value
    setQuery(val)
    clearTimeout(timerRef.current)
    if (val.length < 2) { setResults([]); setOpen(false); return }
    timerRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const r = await searchLocations(val)
        setResults(r)
        setOpen(true)
      } catch { setResults([]) }
      setLoading(false)
    }, 350)
  }

  const select = (loc) => {
    onSelect(loc)
    setQuery('')
    setOpen(false)
    setResults([])
  }

  return (
    <div ref={wrapRef} className="relative" style={{ minWidth: 240 }}>
      <div className="flex items-center gap-2">
        <div className="relative" style={{ flex: 1 }}>
          <input
            className="form-input"
            style={{ paddingLeft: 32, fontSize: 13 }}
            placeholder={t.searchLocation}
            value={query}
            onChange={handleInput}
            onFocus={() => results.length > 0 && setOpen(true)}
          />
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 14 }}>
            {loading ? <Spinner /> : '📍'}
          </span>
        </div>
      </div>
      {current && (
        <div className="text-xs text-muted mt-1">
          Current: <strong>{current.name}{current.state ? ', ' + current.state : ''}</strong>
        </div>
      )}
      {open && results.length > 0 && (
        <div className="location-dropdown">
          {results.map((loc) => (
            <div key={loc.id} className="location-option" onClick={() => select(loc)}>
              <span style={{ marginRight: 6 }}>📍</span>
              <strong>{loc.name}</strong>
              {loc.state && <span className="text-muted"> · {loc.state}</span>}
              <span className="text-muted"> · {loc.country}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
