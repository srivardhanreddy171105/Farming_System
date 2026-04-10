import { useState, useEffect } from 'react'
import { db } from '../firebase'
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore'
import { Spinner } from '../components/UI'
import { History, ShoppingCart, MessageSquare, Tractor, FileText, Filter } from 'lucide-react'

const TABS = [
  { id: 'all', label: 'All', icon: History },
  { id: 'rentals', label: 'Rentals', icon: Tractor },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'posts', label: 'Posts', icon: FileText },
]

export default function HistoryPage({ t, currentUser }) {
  const [tab, setTab] = useState('all')
  const [rentals, setRentals] = useState([])
  const [orders, setOrders] = useState([])
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUser?.uid) { setLoading(false); return }
    let loadCount = 0
    const checkDone = () => { loadCount++; if (loadCount >= 3) setLoading(false) }

    // My rental listings
    const rQ = query(collection(db, 'rentals'))
    const unsub1 = onSnapshot(rQ, (snap) => {
      setRentals(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.ownerId === currentUser.uid))
      checkDone()
    }, () => checkDone())

    // My buy requests
    const oQ = query(collection(db, 'buyRequests'))
    const unsub2 = onSnapshot(oQ, (snap) => {
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(o => o.buyerId === currentUser.uid || o.sellerId === currentUser.uid))
      checkDone()
    }, () => checkDone())

    // My posts
    const pQ = query(collection(db, 'posts'))
    const unsub3 = onSnapshot(pQ, (snap) => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.authorId === currentUser.uid))
      checkDone()
    }, () => checkDone())

    return () => { unsub1(); unsub2(); unsub3() }
  }, [currentUser?.uid])

  const formatTime = (ts) => {
    if (!ts?.toDate) return '—'
    return ts.toDate().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const allItems = []
  if (tab === 'all' || tab === 'rentals') {
    rentals.forEach(r => allItems.push({ type: 'rental', data: r, time: r.createdAt }))
  }
  if (tab === 'all' || tab === 'orders') {
    orders.forEach(o => allItems.push({ type: 'order', data: o, time: o.createdAt }))
  }
  if (tab === 'all' || tab === 'posts') {
    posts.forEach(p => allItems.push({ type: 'post', data: p, time: p.createdAt }))
  }
  allItems.sort((a, b) => (b.time?.seconds || 0) - (a.time?.seconds || 0))

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>{t?.historyTitle || 'Activity History'}</h1>
        <p>{t?.historySubtitle || 'Track your rentals, orders, and community posts'}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
        {TABS.map(tb => {
          const Icon = tb.icon
          return (
            <button key={tb.id} className={`btn btn-sm ${tab === tb.id ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setTab(tb.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Icon size={13} /> {tb.label}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}><Spinner large /></div>
      ) : allItems.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <History size={40} strokeWidth={1} style={{ marginBottom: 12 }} />
          <p>No activity found. Start using the app to build your history!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {allItems.map((item, idx) => (
            <div key={idx} className="card" style={{ padding: '14px 18px' }}>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  {item.type === 'rental' && <Tractor size={16} color="var(--forest-mid)" />}
                  {item.type === 'order' && <ShoppingCart size={16} color="var(--sky-blue)" />}
                  {item.type === 'post' && <FileText size={16} color="var(--sun)" />}
                  <div>
                    <div className="font-bold text-sm">
                      {item.type === 'rental' && `Listed: ${item.data.type}`}
                      {item.type === 'order' && `Order: ${item.data.crop}`}
                      {item.type === 'post' && `Post: ${item.data.title}`}
                    </div>
                    <div className="text-xs text-muted mt-1">
                      {item.type === 'rental' && `₹${item.data.rate}/day · ${item.data.village}`}
                      {item.type === 'order' && `Status: ${item.data.status || 'pending'} · ${item.data.sellerName || item.data.buyerName}`}
                      {item.type === 'post' && `${item.data.category} · ${item.data.village}`}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className={`badge ${item.type === 'rental' ? 'badge-green' : item.type === 'order' ? 'badge-amber' : 'badge-gray'}`}>
                    {item.type}
                  </span>
                  <div className="text-xs text-muted mt-1">{formatTime(item.time)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
