import { useState, useEffect } from 'react'
import { db } from '../firebase'
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp } from 'firebase/firestore'
import { Spinner } from '../components/UI'
import { MapPin, Phone, MessageSquare, ShoppingCart, ClipboardList, Truck, Smartphone, Search } from 'lucide-react'
import { isWithinRadius } from '../utils/geo'

export default function BuyersPage({ t, currentUser, location }) {
  const [cropFilter, setCropFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [buyers, setBuyers] = useState([])
  const [buyersLoading, setBuyersLoading] = useState(true)
  const [cropListings, setCropListings] = useState([])
  const [showListForm, setShowListForm] = useState(false)
  const [showBuyerForm, setShowBuyerForm] = useState(false)
  const [listLoading, setListLoading] = useState(false)

  // Form state for listing produce
  const [listCrop, setListCrop] = useState('')
  const [listQty, setListQty] = useState('')
  const [listPrice, setListPrice] = useState('')
  const [listVillage, setListVillage] = useState(location?.name || '')

  // Form state for registering as buyer
  const [bName, setBName] = useState('')
  const [bCrop, setBCrop] = useState('')
  const [bType, setBType] = useState('trader')
  const [bPrice, setBPrice] = useState('')

  // Real-time Firestore listeners (single useEffect, proper cleanup)
  useEffect(() => {
    let fallbackUnsub1 = null
    let fallbackUnsub2 = null

    // Crop listings
    const q1 = query(collection(db, 'cropListings'), orderBy('createdAt', 'desc'))
    const unsub1 = onSnapshot(q1, (snap) => {
      setCropListings(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    }, () => {
      fallbackUnsub1 = onSnapshot(query(collection(db, 'cropListings')), (snap) => {
        setCropListings(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      })
    })

    // Buyers
    const q2 = query(collection(db, 'realtimeBuyers'), orderBy('createdAt', 'desc'))
    const unsub2 = onSnapshot(q2, (snap) => {
      setBuyers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setBuyersLoading(false)
    }, () => {
      fallbackUnsub2 = onSnapshot(query(collection(db, 'realtimeBuyers')), (snap) => {
        setBuyers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setBuyersLoading(false)
      })
    })

    return () => {
      unsub1(); unsub2()
      if (fallbackUnsub1) fallbackUnsub1()
      if (fallbackUnsub2) fallbackUnsub2()
    }
  }, [])

  const handleListProduce = async () => {
    if (!listCrop || !listQty || !listPrice) {
      alert('Please fill crop name, quantity, and price')
      return
    }
    setListLoading(true)
    try {
      await addDoc(collection(db, 'cropListings'), {
        crop: listCrop,
        quantity: listQty,
        price: parseInt(listPrice, 10),
        village: listVillage || location?.name || 'Unknown',
        lat: location?.lat || null,
        lon: location?.lon || null,
        farmerId: currentUser?.uid || 'guest',
        farmerName: currentUser?.displayName || currentUser?.email || 'Farmer',
        farmerContact: currentUser?.phoneNumber || '',
        createdAt: serverTimestamp(),
      })
      setListCrop(''); setListQty(''); setListPrice(''); setShowListForm(false)
      alert('Produce listed successfully!')
    } catch (err) {
      console.error(err)
      alert('Failed to list produce.')
    }
    setListLoading(false)
  }

  const handleRegisterBuyer = async () => {
    if (!bName || !bCrop || !bPrice) { alert('Please fill all fields'); return; }
    setListLoading(true)
    try {
      await addDoc(collection(db, 'realtimeBuyers'), {
        name: bName,
        location: location?.name || 'Unknown',
        lat: location?.lat || null,
        lon: location?.lon || null,
        crops: [bCrop.toLowerCase()],
        type: bType,
        emoji: '👤',
        avatarBg: '#E0E7FF',
        avatarFg: '#3730A3',
        price: `₹${bPrice}/qt`,
        rating: 'New',
        badge: 'badge-blue',
        badgeText: 'Verified Target',
        createdAt: serverTimestamp()
      })
      setBName(''); setBCrop(''); setBPrice(''); setShowBuyerForm(false)
      alert('Buyer Profile registered successfully!')
    } catch (err) {
      console.error(err); alert('Failed to register buyer.')
    }
    setListLoading(false)
  }

  const handleBuyRequest = async (listing) => {
    try {
      await addDoc(collection(db, 'buyRequests'), {
        listingId: listing.id,
        crop: listing.crop,
        sellerId: listing.farmerId,
        buyerId: currentUser?.uid || 'guest',
        buyerName: currentUser?.displayName || currentUser?.email || 'Buyer',
        status: 'pending',
        createdAt: serverTimestamp(),
      })
      alert(`Buy request sent to ${listing.farmerName} for ${listing.crop}!`)
    } catch (err) {
      console.error(err)
      alert('Failed to send request.')
    }
  }

  const isNear = (buyerLoc) => {
    return isWithinRadius(location, { name: buyerLoc?.toString(), lat: null, lon: null })
  }

  const filtered = buyers.filter(b =>
    (!cropFilter || b.crops?.includes(cropFilter)) &&
    (!typeFilter || b.type === typeFilter) &&
    (!search || b.name?.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="page-enter">
      <div className="page-header">
        <div className="page-header-row">
          <div><h1>{t.buyersTitle}</h1><p>{t.buyersSubtitle}</p></div>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={() => setShowBuyerForm(!showBuyerForm)}>
              {showBuyerForm ? 'Cancel' : '+ Register as Buyer'}
            </button>
            <button className="btn btn-leaf" onClick={() => setShowListForm(!showListForm)}>
              {showListForm ? 'Cancel' : '+ List My Produce'}
            </button>
          </div>
        </div>
      </div>

      {/* List Produce Form */}
      {showListForm && (
        <div className="card mb-4" style={{ animation: 'scaleIn 0.2s ease' }}>
          <div className="card-title">List Your Produce</div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Crop Name</label>
              <input className="form-input" placeholder="e.g. Tomato, Paddy" value={listCrop} onChange={e => setListCrop(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Quantity (quintals)</label>
              <input className="form-input" type="text" placeholder="e.g. 50" value={listQty} onChange={e => setListQty(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Asking Price (₹/quintal)</label>
              <input className="form-input" type="number" placeholder="e.g. 2500" value={listPrice} onChange={e => setListPrice(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Village / Location</label>
              <input className="form-input" value={listVillage} onChange={e => setListVillage(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary mt-2" onClick={handleListProduce} disabled={listLoading}>
            {listLoading ? <><Spinner /> Listing...</> : 'List Produce'}
          </button>
        </div>
      )}

      {/* Target Buyer Registration Form */}
      {showBuyerForm && (
        <div className="card mb-4" style={{ animation: 'scaleIn 0.2s ease', borderLeft: '4px solid var(--primary)' }}>
          <div className="card-title">Register Local Buyer Profile</div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Firm/Buyer Name</label>
              <input className="form-input" placeholder="e.g. Murugan Traders" value={bName} onChange={e => setBName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Crop</label>
              <input className="form-input" placeholder="e.g. Tomato" value={bCrop} onChange={e => setBCrop(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Buyer Type</label>
              <select className="form-input form-select" value={bType} onChange={e => setBType(e.target.value)}>
                <option value="trader">Trader</option>
                <option value="fpo">FPO</option>
                <option value="processor">Processor</option>
                <option value="export">Exporter</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Target Price (₹/quintal)</label>
              <input className="form-input" type="number" placeholder="e.g. 1500" value={bPrice} onChange={e => setBPrice(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary mt-2" onClick={handleRegisterBuyer} disabled={listLoading}>
            {listLoading ? <><Spinner /> Registering...</> : 'Register Buyer'}
          </button>
        </div>
      )}

      {/* Farmer Crop Listings */}
      {cropListings.length > 0 && (
        <div className="card mb-4">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <ShoppingCart size={16} /> Available Produce from Farmers
          </div>
          <div className="grid-3">
            {cropListings.map(l => (
              <div key={l.id} style={{ background: 'var(--bg)', padding: 14, borderRadius: 'var(--radius-sm)' }}>
                <div className="font-bold text-sm">{l.crop}</div>
                <div className="text-xs text-muted mt-1">{l.quantity} · <MapPin size={10} style={{ display: 'inline' }} /> {l.village}</div>
                <div style={{ fontWeight: 700, color: 'var(--forest-mid)', fontSize: 14, margin: '4px 0' }}>₹{l.price?.toLocaleString('en-IN')}/qt</div>
                <div className="text-xs text-muted">by {l.farmerName}</div>
                {currentUser?.uid !== l.farmerId && (
                  <button className="btn btn-sm btn-primary btn-full mt-2" onClick={() => handleBuyRequest(l)}
                    style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', fontSize: 11 }}>
                    <ShoppingCart size={12} /> Request to Buy
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
        <select className="form-input form-select" style={{ flex: 1, minWidth: 130 }}
          value={cropFilter} onChange={e => setCropFilter(e.target.value)}>
          <option value="">{t.allCrops}</option>
          {['tomato', 'paddy', 'onion', 'banana'].map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
        </select>
        <select className="form-input form-select" style={{ flex: 1, minWidth: 130 }}
          value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">{t.allTypes}</option>
          {[['trader', 'Trader'], ['processor', 'Processor'], ['fpo', 'FPO'], ['export', 'Exporter']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input className="form-input" style={{ flex: 2, minWidth: 180 }} placeholder={t.searchBuyers} value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Buyer Cards */}
      {buyersLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center' }}>
          <Spinner large />
          <div style={{ marginTop: 10, color: 'var(--text-muted)' }}>Loading buyers...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <Search size={40} strokeWidth={1} style={{ marginBottom: 10 }} />
          <div>No buyers found. Register as a buyer or adjust your filters.</div>
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map(b => (
            <div key={b.id} className="buyer-card">
              <div className="flex gap-3 items-start">
                <div className="buyer-avatar" style={{ background: b.avatarBg, color: b.avatarFg }}>
                  {b.emoji}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="font-bold" style={{ fontSize: 14 }}>{b.name}</div>
                  <div className="text-xs text-muted mt-1" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <MapPin size={10} /> {b.location}
                  </div>
                  <div className="flex gap-2 mt-2 items-center" style={{ flexWrap: 'wrap' }}>
                    <span className={`badge ${b.badge}`}>{b.badgeText}</span>
                    <span style={{ fontSize: 12, color: 'var(--sun)' }}>{b.rating}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontFamily: 'Fraunces,serif', fontSize: '1rem', fontWeight: 700, color: 'var(--forest-mid)' }}>{b.price}</div>
                  <div className="text-xs text-muted mt-1">offered</div>
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button className="btn btn-primary btn-sm" style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}
                  onClick={() => alert(`Contact request sent to ${b.name}!\nThey will call you within 2 hours.`)}>
                  <Phone size={13} /> {t.contact}
                </button>
                <button className="btn btn-ghost btn-sm" style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}
                  onClick={() => alert(`Opening chat with ${b.name}...`)}>
                  <MessageSquare size={13} /> {t.chat2 || 'Chat'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Direct selling tips */}
      <div className="card mt-4">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <ClipboardList size={16} /> Tips for Direct Selling
        </div>
        <div className="grid-3">
          {[
            { icon: <ClipboardList size={24} color="var(--text-muted)" />, title: 'Grade Your Produce', desc: 'Sort by size and quality before approaching buyers — Grade A commands 20–30% premium.' },
            { icon: <Smartphone size={24} color="var(--text-muted)" />, title: 'WhatsApp Groups', desc: 'Join local farmer WhatsApp groups and FPO networks for daily buyer contacts and price alerts.' },
            { icon: <Truck size={24} color="var(--text-muted)" />, title: 'Collective Transport', desc: 'Pool transport with 2–3 neighboring farmers to reduce logistics cost and meet minimum order quantities.' },
          ].map((tip, i) => (
            <div key={i} style={{ padding: '14px', background: 'var(--bg)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ marginBottom: 6 }}>{tip.icon}</div>
              <div className="font-bold text-sm mb-2">{tip.title}</div>
              <div className="text-xs text-muted">{tip.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
