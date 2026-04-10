import { useState, useEffect } from 'react'
import { db } from '../firebase'
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, where } from 'firebase/firestore'
import { Spinner } from '../components/UI'
import { ShoppingCart, MapPin, Phone, Search, Filter, Star, TrendingUp, Package, Navigation, Trash2, Edit2, Check, X, Clock } from 'lucide-react'
import { isWithinRadius } from '../utils/geo'

const CROP_CATEGORIES = ['All', 'Vegetables', 'Grains', 'Fruits', 'Spices', 'Pulses']
const LOCATIONS = ['All', 'Tiruchirappalli', 'Thanjavur', 'Madurai', 'Coimbatore', 'Salem', 'Erode', 'Dindigul']

export default function BuyerDashboard({ t, currentUser, location }) {
  const [activeTab, setActiveTab] = useState('orders') // 'orders' or 'market'
  
  // Market State
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [locationFilter, setLocationFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [orderLoading, setOrderLoading] = useState(null)
  const [sharedGeo, setSharedGeo] = useState(false)

  // Orders State
  const [myOrders, setMyOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editQty, setEditQty] = useState('')

  // 1. Fetch Market Listings
  useEffect(() => {
    const q = query(collection(db, 'cropListings'), orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setListings(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }, () => {
      const fallback = query(collection(db, 'cropListings'))
      onSnapshot(fallback, (snap) => {
        setListings(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      })
    })
    return () => unsub()
  }, [])

  // 2. Fetch My Orders
  useEffect(() => {
    if (!currentUser?.uid) return
    const q = query(collection(db, 'buyRequests'), where('buyerId', '==', currentUser.uid))
    const unsub = onSnapshot(q, (snap) => {
      const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      // sort client-side descending to avoid needing a composite index immediately
      orders.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (new Date(a.createdAt).getTime() || 0);
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (new Date(b.createdAt).getTime() || 0);
        return timeB - timeA;
      })
      setMyOrders(orders)
      setOrdersLoading(false)
    })
    return () => unsub()
  }, [currentUser])

  // Static pricing — no dynamic fluctuation
  const getPrice = (l) => l.price || 0

  const handleShareLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(() => {
        setSharedGeo(true)
        alert('Location shared successfully! We are now highlighting farmers within a 30km radius of your current location.')
      }, () => {
        alert('Unable to retrieve your location. Please check browser permissions.')
      })
    } else {
      alert('Geolocation is not supported by your browser.')
    }
  }

  const handleOrder = async (listing) => {
    setOrderLoading(listing.id)
    try {
      await addDoc(collection(db, 'buyRequests'), {
        listingId: listing.id,
        crop: listing.crop,
        quantity: listing.quantity,
        price: getPrice(listing),
        sellerId: listing.farmerId,
        sellerName: listing.farmerName,
        buyerId: currentUser?.uid || 'guest',
        buyerName: currentUser?.displayName || currentUser?.email || 'Buyer',
        buyerContact: currentUser?.phoneNumber || '',
        status: 'pending',
        createdAt: serverTimestamp(),
      })
      alert(`Order request sent to ${listing.farmerName} for ${listing.crop}!`)
      setActiveTab('orders')
    } catch (err) {
      console.error(err)
      alert('Failed to send order request.')
    }
    setOrderLoading(null)
  }

  const handleUpdateOrder = async (orderId) => {
    try {
      await updateDoc(doc(db, 'buyRequests', orderId), {
        quantity: editQty
      })
      setEditingId(null)
    } catch (err) {
      console.error(err)
      alert('Failed to update order.')
    }
  }

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to cancel and delete this order request?")) return;
    try {
      await deleteDoc(doc(db, 'buyRequests', orderId))
    } catch (err) {
      console.error(err)
      alert('Failed to delete order.')
    }
  }

  const filteredMarket = listings.filter(l => {
    const matchLoc = locationFilter === 'All' || (l.village && l.village.toLowerCase().includes(locationFilter.toLowerCase()))
    const matchSearch = !searchTerm || (l.crop && l.crop.toLowerCase().includes(searchTerm.toLowerCase()))
    return matchLoc && matchSearch
  })

  return (
    <div className="page-enter">
      <div className="page-header" style={{ marginBottom: 20 }}>
        <h1>{t?.buyerDashTitle || 'Buyer Dashboard'}</h1>
        <p>{t?.buyerDashSubtitle || 'Manage your active purchases and discover local farmers near you.'}</p>
      </div>

      {/* TABS */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, borderBottom: '2px solid var(--border)' }}>
        <button 
          onClick={() => setActiveTab('orders')}
          style={{
            padding: '12px 24px', background: 'transparent', border: 'none',
            fontSize: 16, fontWeight: 600, cursor: 'pointer',
            color: activeTab === 'orders' ? 'var(--sky-blue)' : 'var(--text-muted)',
            borderBottom: activeTab === 'orders' ? '3px solid var(--sky-blue)' : '3px solid transparent',
            marginBottom: -2, display: 'flex', alignItems: 'center', gap: 8
          }}
        >
          <ShoppingCart size={18} /> My Orders
          {myOrders.length > 0 && (
            <span style={{ background: 'var(--sky-blue)', color: '#fff', fontSize: 11, padding: '2px 8px', borderRadius: 12 }}>{myOrders.length}</span>
          )}
        </button>
        <button 
          onClick={() => setActiveTab('market')}
          style={{
            padding: '12px 24px', background: 'transparent', border: 'none',
            fontSize: 16, fontWeight: 600, cursor: 'pointer',
            color: activeTab === 'market' ? 'var(--leaf)' : 'var(--text-muted)',
            borderBottom: activeTab === 'market' ? '3px solid var(--leaf)' : '3px solid transparent',
            marginBottom: -2, display: 'flex', alignItems: 'center', gap: 8
          }}
        >
          <Package size={18} /> Marketplace
        </button>
      </div>

      {/* ─── MY ORDERS TAB ─── */}
      {activeTab === 'orders' && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>Items You Are Buying</h2>
          </div>

          {ordersLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}><Spinner large /></div>
          ) : myOrders.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
              <ShoppingCart size={48} strokeWidth={1} style={{ marginBottom: 16, opacity: 0.5, margin: '0 auto' }} />
              <h3 style={{ fontSize: 18, color: 'var(--text)', marginBottom: 8 }}>No Recent Orders</h3>
              <p>You haven't requested to buy anything yet.</p>
              <button className="btn btn-primary mt-3" onClick={() => setActiveTab('market')}>Explore Marketplace</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {myOrders.map(order => (
                <div key={order.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>{order.crop}</h3>
                        <span className={`badge badge-${order.status === 'approved' ? 'green' : order.status === 'rejected' ? 'red' : 'blue'}`}>
                          {order.status || 'pending'}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                        Sold by <span style={{ fontWeight: 600, color: 'var(--text)' }}>{order.sellerName}</span>
                      </div>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--forest-mid)', fontFamily: 'Fraunces,serif' }}>
                      ₹{order.price?.toLocaleString('en-IN')}/qt
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg)', padding: '12px 16px', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Requested Quantity</div>
                      {editingId === order.id ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                          <input 
                            type="text" 
                            className="form-input" 
                            style={{ margin: 0, padding: '4px 8px', width: 100 }} 
                            value={editQty} 
                            onChange={e => setEditQty(e.target.value)} 
                          />
                          <button className="btn btn-sm btn-primary" style={{ padding: '6px' }} onClick={() => handleUpdateOrder(order.id)}><Check size={14} /></button>
                          <button className="btn btn-sm btn-ghost" style={{ padding: '6px' }} onClick={() => setEditingId(null)}><X size={14} /></button>
                        </div>
                      ) : (
                        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginTop: 2 }}>
                          {order.quantity}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {editingId !== order.id && order.status === 'pending' && (
                        <button className="btn btn-ghost btn-sm" onClick={() => { setEditingId(order.id); setEditQty(order.quantity); }}>
                          <Edit2 size={14} /> Edit
                        </button>
                      )}
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--alert-red)' }} onClick={() => handleDeleteOrder(order.id)}>
                        <Trash2 size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── MARKETPLACE TAB ─── */}
      {activeTab === 'market' && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>Discover Local Crops</h2>
            <button 
              className={`btn ${sharedGeo ? 'btn-primary' : 'btn-outline'}`} 
              onClick={handleShareLocation}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <Navigation size={16} /> 
              {sharedGeo ? 'Location Shared (30km Radius)' : 'Share Location (~30km Radius)'}
            </button>
          </div>

          <div className="flex gap-3 mb-6" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 180 }}>
              <Search size={14} color="var(--text-muted)" />
              <input className="form-input" style={{ flex: 1, margin: 0 }} placeholder="Search crops globally..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Filter size={14} color="var(--text-muted)" />
              <select className="form-input form-select" style={{ width: 'auto', margin: 0 }} value={locationFilter} onChange={e => setLocationFilter(e.target.value)}>
                {LOCATIONS.map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}><Spinner large /></div>
          ) : filteredMarket.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <Package size={40} strokeWidth={1} style={{ marginBottom: 12, margin: '0 auto', opacity: 0.5 }} />
              <p>No crops available matching your criteria.</p>
            </div>
          ) : (
            <div className="grid-3">
              {filteredMarket.map((l, index) => {
                const currentPrice = getPrice(l)
                const priceDiff = currentPrice - (l.price || 0)
                
                // Real 30km geo filtering using Haversine formula
                const isNear = sharedGeo
                  ? isWithinRadius(location, { name: l.village, lat: l.lat, lon: l.lon })
                  : (locationFilter !== 'All' && l.village?.toLowerCase().includes(locationFilter.toLowerCase()))

                return (
                  <div key={l.id} className="card" style={{ display: 'flex', flexDirection: 'column', transition: 'all 0.2s', position: 'relative' }}>
                    {isNear && (
                      <div style={{ position: 'absolute', top: -10, right: 10, background: 'var(--leaf)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 12, boxShadow: '0 4px 12px rgba(34,197,94,0.3)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={10} /> Near You (&lt; 30km)
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center" style={{ marginBottom: 8, marginTop: isNear ? 8 : 0 }}>
                      <div className="font-bold" style={{ fontSize: 16 }}>{l.crop}</div>
                      <span className="badge badge-green">{l.quantity}</span>
                    </div>

                    <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--forest-mid)', fontFamily: 'Fraunces,serif' }}>
                      ₹{currentPrice.toLocaleString('en-IN')}/qt
                      {priceDiff !== 0 && (
                        <span style={{ fontSize: 11, marginLeft: 6, color: priceDiff > 0 ? 'var(--alert-red)' : 'var(--leaf)' }}>
                          {priceDiff > 0 ? '▲' : '▼'} ₹{Math.abs(priceDiff)}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-muted mt-3" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} color="var(--sky-blue)" /> {l.village || 'Unknown Location'}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Star size={12} color="var(--sun)" /> {l.farmerName}</span>
                      {l.farmerContact && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12} color="var(--text-muted)" /> {l.farmerContact}</span>}
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: 16, display: 'flex', gap: 8 }}>
                      <button className="btn btn-primary btn-sm" style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}
                        onClick={() => handleOrder(l)}
                        disabled={orderLoading === l.id}>
                        {orderLoading === l.id ? <Spinner /> : <><ShoppingCart size={14} /> Buy Now</>}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
