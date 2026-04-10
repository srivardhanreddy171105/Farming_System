import { useState, useEffect } from 'react'
import { db } from '../firebase'
import { collection, addDoc, deleteDoc, doc, updateDoc, query, orderBy, serverTimestamp, onSnapshot } from 'firebase/firestore'
import { Spinner } from '../components/UI'
import { MapPin, Phone, Eye, X, Tractor as TractorIcon } from 'lucide-react'
import { isWithinRadius } from '../utils/geo'

const EQUIPMENT_ICONS = {
  'Tractor': '🚜', 'Pump Set': '💧', 'Harvester': '🌾', 'Sprayer': '🎒',
  'Rotavator': '⚙️', 'Seed Drill': '🌱', 'Land Leveler': '📐', 'Weeder': '🌿'
}

export default function RentalPage({ t, currentUser, location }) {
  const [filter, setFilter] = useState('all')
  const [rentals, setRentals] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [selectedRental, setSelectedRental] = useState(null)

  // Form State
  const [type, setType] = useState('Tractor')
  const [rate, setRate] = useState('')
  const [village, setVillage] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [untilDate, setUntilDate] = useState('')
  const [contact, setContact] = useState('')
  const [description, setDescription] = useState('')

  const getDynamicPrice = (rental) => {
    return rental.rate || 0
  }

  useEffect(() => {
    setLoading(true)
    const q = query(collection(db, 'rentals'), orderBy('createdAt', 'desc'))
    const unsubscribe = onSnapshot(q, (snap) => {
      setRentals(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }, (err) => {
      console.error('Firebase Rental Error:', err)
      
      // Fallback query without orderBy just in case it requires an index
      const fallbackUnsub = onSnapshot(collection(db, 'rentals'), (snapFallback) => {
        setRentals(snapFallback.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      }, (fallbackErr) => {
        console.error('Firebase Rental Fallback Error:', fallbackErr)
        setLoading(false)
      })
      
      return () => fallbackUnsub()
    })
    return () => unsubscribe()
  }, [])

  const handleSubmit = async () => {
    if (!rate || !village || !contact || !fromDate || !untilDate) {
      alert('Please fill all required fields')
      return
    }
    setSubmitLoading(true)
    try {
      await addDoc(collection(db, 'rentals'), {
        type, rate: parseInt(rate, 10), village, fromDate, untilDate, contact,
        description: description.trim(),
        lat: location?.lat || null,
        lon: location?.lon || null,
        ownerId: currentUser?.uid || 'guest',
        ownerName: currentUser?.displayName || currentUser?.email || 'Farmer',
        createdAt: serverTimestamp(),
        avail: true
      })
      alert('Equipment listed successfully!')
      setRate(''); setVillage(''); setContact(''); setFromDate('')
      setUntilDate(''); setDescription('')
    } catch (err) {
      console.error(err)
      alert('Failed to list equipment.')
    }
    setSubmitLoading(false)
  }

  const toggleAvailability = async (id, currentAvail) => {
    try { await updateDoc(doc(db, 'rentals', id), { avail: !currentAvail }) } catch (err) { console.error(err) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing?')) return
    try { await deleteDoc(doc(db, 'rentals', id)) } catch (err) { console.error(err) }
  }

  const isNear = (rental) => {
    return isWithinRadius(location, { name: rental.village, lat: rental.lat, lon: rental.lon })
  }

  const categories = ['all', 'tractor', 'pump', 'harvester', 'sprayer']
  const filtered = rentals.filter(r =>
    filter === 'all' || (r.type && r.type.toLowerCase().includes(filter.toLowerCase()))
  ).sort((a, b) => {
    const aN = isNear(a) ? 1 : 0
    const bN = isNear(b) ? 1 : 0
    return bN - aN
  })

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>{t.rentalTitle}</h1>
        <p>{t.rentalSubtitle}</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
        {categories.map(c => (
          <button key={c} className={`btn btn-sm ${filter === c ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter(c)}>
            {c.charAt(0).toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center' }}>
          <Spinner large />
          <div style={{ marginTop: 10, color: 'var(--text-muted)' }}>Loading equipment...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '3rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius)' }}>
          <TractorIcon size={40} strokeWidth={1} color="var(--text-muted)" />
          <p style={{ marginTop: 10, color: 'var(--text-muted)' }}>No equipment listings available. List yours below!</p>
        </div>
      ) : (
        <div className="grid-4 mb-4">
          {filtered.map((r) => (
            <div key={r.id} style={{
              background: 'var(--bg-card)', borderRadius: 'var(--radius)',
              padding: '1.25rem', border: '1.5px solid var(--border)',
              transition: 'all 0.2s', display: 'flex', flexDirection: 'column'
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--leaf)'; e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: '1.6rem' }}>{EQUIPMENT_ICONS[r.type] || '🛠️'}</span>
                {isNear(r) && <span className="badge badge-green" style={{ fontSize: 10 }}><MapPin size={10} /> Near</span>}
              </div>
              <div className="font-bold text-sm">{r.type}</div>
              <div className="text-xs text-muted mt-1" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <MapPin size={10} /> {r.village} · {r.ownerName}
              </div>
              <div className="text-xs text-muted mt-1" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <Phone size={10} /> {r.contact}
              </div>
              <div style={{ fontFamily: 'Fraunces,serif', fontSize: '1.05rem', fontWeight: 700, color: 'var(--forest-mid)', margin: '6px 0' }}>
                ₹{getDynamicPrice(r)}/day
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 400, marginLeft: 6 }}>
                  (base ₹{r.rate})
                </span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: r.avail ? 'var(--forest-mid)' : 'var(--alert-red)', marginBottom: 8 }}>
                {r.avail ? t.available : t.booked}
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button className="btn btn-sm btn-ghost btn-full" onClick={() => setSelectedRental(r)}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', fontSize: 11 }}>
                  <Eye size={12} /> View Details
                </button>
                {currentUser?.uid === r.ownerId ? (
                  <div className="flex gap-2">
                    <button className="btn btn-sm btn-ghost" style={{ flex: 1, fontSize: 11, padding: '4px 8px' }}
                      onClick={() => toggleAvailability(r.id, r.avail)}>
                      {r.avail ? 'Mark Booked' : 'Mark Available'}
                    </button>
                    <button className="btn btn-sm" style={{ flex: 1, fontSize: 11, color: '#fff', backgroundColor: 'var(--alert-red)', padding: '4px 8px' }}
                      onClick={() => handleDelete(r.id)}>
                      Delete
                    </button>
                  </div>
                ) : (
                  <button
                    className={`btn btn-sm btn-full ${r.avail ? 'btn-primary' : 'btn-ghost'}`}
                    disabled={!r.avail}
                    onClick={() => r.avail && alert(`Booking request sent!\nCall ${r.contact} to confirm.`)}
                    style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}
                  >
                    <Phone size={12} /> {r.avail ? 'Contact Owner' : t.notifyMe}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Details Modal */}
      {selectedRental && (
        <div className="modal-overlay" onClick={() => setSelectedRental(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>{EQUIPMENT_ICONS[selectedRental.type] || '🛠️'} {selectedRental.type}</span>
              <button className="modal-close" onClick={() => setSelectedRental(null)}><X size={18} /></button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
                  <div className="text-xs text-muted">Owner</div>
                  <div className="font-bold text-sm">{selectedRental.ownerName}</div>
                </div>
                <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
                  <div className="text-xs text-muted">Location</div>
                  <div className="font-bold text-sm">{selectedRental.village}</div>
                </div>
                <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
                  <div className="text-xs text-muted">Base Rate</div>
                  <div className="font-bold text-sm" style={{ color: 'var(--forest-mid)' }}>₹{selectedRental.rate}/day</div>
                </div>
                <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
                  <div className="text-xs text-muted">Current Price</div>
                  <div className="font-bold text-sm" style={{ color: 'var(--forest-mid)' }}>₹{getDynamicPrice(selectedRental)}/day</div>
                </div>
                <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
                  <div className="text-xs text-muted">Available From</div>
                  <div className="font-bold text-sm">{selectedRental.fromDate || '—'}</div>
                </div>
                <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
                  <div className="text-xs text-muted">Available Until</div>
                  <div className="font-bold text-sm">{selectedRental.untilDate || '—'}</div>
                </div>
              </div>

              {selectedRental.description && (
                <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
                  <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Description</div>
                  <div style={{ fontSize: 13, lineHeight: 1.5 }}>{selectedRental.description}</div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <Phone size={14} color="var(--leaf)" />
                <a href={`tel:${selectedRental.contact}`} style={{ color: 'var(--leaf)', fontWeight: 600  }}>{selectedRental.contact}</a>
              </div>

              <div className="flex gap-2">
                <button className="btn btn-primary btn-full" onClick={() => {
                  alert(`Booking request sent!\nCall ${selectedRental.contact} to confirm.`)
                  setSelectedRental(null)
                }} disabled={!selectedRental.avail}>
                  {selectedRental.avail ? 'Contact Owner' : 'Currently Booked'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* List Equipment form */}
      <div className="card">
        <div className="card-title">{t.listEquipment} for Rent</div>
        <div className="grid-2">
          <div>
            <div className="form-group">
              <label className="form-label">Equipment Type</label>
              <input className="form-input" list="equip_list" placeholder="e.g. Tractor, Drone, Thresher" value={type} onChange={e => setType(e.target.value)} />
              <datalist id="equip_list">
                {Object.keys(EQUIPMENT_ICONS).map(e => <option key={e} value={e} />)}
              </datalist>
            </div>
            <div className="form-group">
              <label className="form-label">Rate (₹ per day)</label>
              <input className="form-input" type="number" placeholder="e.g. 1200" min={0} value={rate} onChange={e => setRate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Village / Location</label>
              <input className="form-input" type="text" placeholder="e.g. Srirangam, Trichy" value={village} onChange={e => setVillage(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Description (optional)</label>
              <textarea className="form-input" rows={3} placeholder="Condition, brand, model, etc." value={description} onChange={e => setDescription(e.target.value)} style={{ resize: 'vertical' }} />
            </div>
          </div>
          <div>
            <div className="form-group">
              <label className="form-label">Available From</label>
              <input className="form-input" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Available Until</label>
              <input className="form-input" type="date" value={untilDate} onChange={e => setUntilDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Number</label>
              <input className="form-input" type="tel" placeholder="Your WhatsApp number" value={contact} onChange={e => setContact(e.target.value)} />
            </div>
          </div>
        </div>
        <button className="btn btn-leaf mt-2" onClick={handleSubmit} disabled={submitLoading}>
          {submitLoading ? <><Spinner /> Listing...</> : 'List Equipment'}
        </button>
      </div>
    </div>
  )
}
