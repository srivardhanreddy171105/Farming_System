import { useState, useEffect, useRef } from 'react'
import { db } from '../firebase'
import { collection, addDoc, deleteDoc, doc, query, orderBy, serverTimestamp, onSnapshot, setDoc } from 'firebase/firestore'
import { Spinner, Alert } from '../components/UI'
import { MapPin, Phone, Trash2, Send, Filter, MessageSquare, Circle, Users, FileText } from 'lucide-react'
import { isWithinRadius } from '../utils/geo'

const CATEGORIES = ['All', 'Pesticide', 'Seed', 'Farming Tip', 'Equipment', 'General']
const CHAT_ROOMS = [
  { id: 'general', name: 'General Discussion', desc: 'Open for all farmers and buyers' },
  { id: 'market-talk', name: 'Market Talk', desc: 'Price discussions and selling tips' },
  { id: 'pest-help', name: 'Pest & Disease Help', desc: 'Ask for advice on crop problems' },
  { id: 'equipment', name: 'Equipment Sharing', desc: 'Find and share equipment' },
]

export default function FarmerNetwork({ t, currentUser, location }) {
  const [activeTab, setActiveTab] = useState('posts') // 'posts' or 'chat'

  // ── POSTS STATE ──
  const [posts, setPosts] = useState([])
  const [postsLoading, setPostsLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Farming Tip')
  const [imageUrl, setImageUrl] = useState('')

  // ── CHAT STATE ──
  const [activeRoom, setActiveRoom] = useState(CHAT_ROOMS[0].id)
  const [messages, setMessages] = useState([])
  const [chatLoading, setChatLoading] = useState(true)
  const [chatInput, setChatInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef(null)

  // ── POSTS: Firestore listener ──
  useEffect(() => {
    setPostsLoading(true)
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setPostsLoading(false)
    }, (err) => {
      console.error('Firebase Posts Error:', err)
      const fallbackUnsub = onSnapshot(collection(db, 'posts'), (snapFallback) => {
        setPosts(snapFallback.docs.map(d => ({ id: d.id, ...d.data() })))
        setPostsLoading(false)
      }, (err2) => {
        console.error('Firebase Posts Fallback Error:', err2)
        setPostsLoading(false)
      })
      return () => fallbackUnsub()
    })
    return () => unsub()
  }, [])

  // ── CHAT: Firestore listener ──
  useEffect(() => {
    if (activeTab !== 'chat') return
    setChatLoading(true)
    const q = query(collection(db, 'chats', activeRoom, 'messages'), orderBy('createdAt', 'asc'))
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setChatLoading(false)
    }, () => {
      const fallback = query(collection(db, 'chats', activeRoom, 'messages'))
      onSnapshot(fallback, (snap) => {
        const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        msgs.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0))
        setMessages(msgs)
        setChatLoading(false)
      })
    })
    return () => unsub()
  }, [activeRoom, activeTab])

  // Chat auto-scroll
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  // Presence
  useEffect(() => {
    if (!currentUser?.uid) return
    const presRef = doc(db, 'presence', currentUser.uid)
    setDoc(presRef, { name: currentUser.displayName || currentUser.email || 'Farmer', lastSeen: serverTimestamp(), online: true }, { merge: true })
    return () => { setDoc(presRef, { online: false, lastSeen: serverTimestamp() }, { merge: true }) }
  }, [currentUser])

  // ── POSTS LOGIC ──
  const isNear = (v) => {
    return isWithinRadius(location, { name: v })
  }

  const filtered = posts
    .filter(p => filter === 'All' || p.category === filter)
    .sort((a, b) => (isNear(b.village) ? 1 : 0) - (isNear(a.village) ? 1 : 0))

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) { alert('Please fill in title and description'); return }
    setSubmitLoading(true)
    try {
      await addDoc(collection(db, 'posts'), {
        title: title.trim(), description: description.trim(), category,
        imageUrl: imageUrl.trim(),
        authorId: currentUser?.uid || 'guest',
        authorName: currentUser?.displayName || currentUser?.email || 'Farmer',
        village: location?.name || 'Unknown',
        contact: currentUser?.phoneNumber || '',
        createdAt: serverTimestamp()
      })
      setTitle(''); setDescription(''); setImageUrl(''); setShowForm(false)
    } catch (err) { console.error(err); alert('Failed to post.') }
    setSubmitLoading(false)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this post?')) return
    try { await deleteDoc(doc(db, 'posts', id)) } catch (err) { console.error(err) }
  }

  const formatTime = (ts) => {
    if (!ts?.toDate) return ''
    const d = ts.toDate(), now = new Date(), mins = Math.floor((now - d) / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  }

  // ── CHAT LOGIC ──
  const sendMessage = async () => {
    const text = chatInput.trim()
    if (!text || sending) return
    setChatInput(''); setSending(true)
    try {
      await addDoc(collection(db, 'chats', activeRoom, 'messages'), {
        text, senderId: currentUser?.uid || 'guest',
        senderName: currentUser?.displayName || currentUser?.email || 'Farmer',
        createdAt: serverTimestamp(),
      })
    } catch (err) { console.error('Send failed:', err) }
    setSending(false)
  }
  const handleKeyDown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }
  const isMe = (msg) => msg.senderId === (currentUser?.uid || 'guest')
  const formatChatTime = (ts) => ts?.toDate ? ts.toDate().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <div className="page-enter">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>{t?.networkTitle || 'Farmer Network'}</h1>
            <p>{t?.networkSubtitle || 'Share tips, chat, and connect with nearby farmers'}</p>
          </div>
          {activeTab === 'posts' && (
            <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
              {showForm ? 'Cancel' : '+ New Post'}
            </button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: 0, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)', marginBottom: 16 }}>
        <button onClick={() => setActiveTab('posts')} style={{
          flex: 1, padding: '10px 0', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: 'all 0.2s',
          background: activeTab === 'posts' ? 'var(--leaf)' : 'var(--bg)', color: activeTab === 'posts' ? '#fff' : 'var(--text-muted)',
        }}>
          <FileText size={14} /> Posts & Tips
        </button>
        <button onClick={() => setActiveTab('chat')} style={{
          flex: 1, padding: '10px 0', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: 'all 0.2s',
          background: activeTab === 'chat' ? 'var(--leaf)' : 'var(--bg)', color: activeTab === 'chat' ? '#fff' : 'var(--text-muted)',
          borderLeft: '1px solid var(--border)',
        }}>
          <MessageSquare size={14} /> Live Chat
        </button>
      </div>

      {/* ═══════════ POSTS TAB ═══════════ */}
      {activeTab === 'posts' && (
        <>
          {showForm && (
            <div className="card mb-4" style={{ animation: 'scaleIn 0.2s ease' }}>
              <div className="card-title">Share with Farmers</div>
              <div className="grid-2">
                <div>
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input className="form-input" placeholder="e.g. Best pesticide for tomato blight" value={title} onChange={e => setTitle(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-input form-select" value={category} onChange={e => setCategory(e.target.value)}>
                      {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Image URL (optional)</label>
                    <input className="form-input" placeholder="https://..." value={imageUrl} onChange={e => setImageUrl(e.target.value)} />
                  </div>
                </div>
                <div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-input" rows={6} placeholder="Share your experience..." value={description} onChange={e => setDescription(e.target.value)} style={{ resize: 'vertical' }} />
                  </div>
                </div>
              </div>
              <button className="btn btn-leaf mt-2" onClick={handleSubmit} disabled={submitLoading} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                {submitLoading ? <><Spinner /> Posting...</> : <><Send size={14} /> Post to Network</>}
              </button>
            </div>
          )}

          <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <Filter size={14} style={{ color: 'var(--text-muted)' }} />
            {CATEGORIES.map(c => (
              <button key={c} className={`btn btn-sm ${filter === c ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter(c)}>{c}</button>
            ))}
          </div>

          {postsLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}><Spinner large /><div className="text-muted mt-2">Loading posts...</div></div>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}><p>No posts found. Be the first to share!</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {filtered.map(p => (
                <div key={p.id} className="card" style={{ animation: 'fadeIn 0.3s ease' }}>
                  <div className="flex justify-between items-center" style={{ marginBottom: 8 }}>
                    <div className="flex items-center gap-2">
                      <span className={`badge ${p.category === 'Pesticide' ? 'badge-red' : p.category === 'Seed' ? 'badge-green' : p.category === 'Equipment' ? 'badge-amber' : 'badge-gray'}`}>{p.category}</span>
                      {isNear(p.village) && <span className="badge badge-green" style={{ fontSize: 10 }}><MapPin size={10} /> Near You</span>}
                      <span className="text-xs text-muted">{formatTime(p.createdAt)}</span>
                    </div>
                    {currentUser?.uid === p.authorId && (
                      <button className="btn btn-sm btn-ghost" onClick={() => handleDelete(p.id)} style={{ color: 'var(--alert-red)', padding: '4px 8px' }}><Trash2 size={13} /></button>
                    )}
                  </div>
                  <div className="font-bold" style={{ fontSize: 15, marginBottom: 6 }}>{p.title}</div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 10, whiteSpace: 'pre-wrap' }}>{p.description}</p>
                  {p.imageUrl && <img src={p.imageUrl} alt="" style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 'var(--radius-sm)', marginBottom: 10, objectFit: 'cover' }} />}
                  <div className="flex items-center gap-4 text-xs text-muted" style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                    <span>{p.authorName}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><MapPin size={11} /> {p.village}</span>
                    {p.contact && <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Phone size={11} /> {p.contact}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ═══════════ CHAT TAB ═══════════ */}
      {activeTab === 'chat' && (
        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 16, minHeight: 480 }}>
          {/* Room List */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={14} /> Chat Rooms
            </div>
            {CHAT_ROOMS.map(r => (
              <button key={r.id} onClick={() => setActiveRoom(r.id)} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
                width: '100%', border: 'none', cursor: 'pointer', textAlign: 'left',
                background: activeRoom === r.id ? 'var(--bg)' : 'transparent',
                borderLeft: activeRoom === r.id ? '3px solid var(--leaf)' : '3px solid transparent',
                transition: 'all 0.15s',
              }}>
                <MessageSquare size={15} color={activeRoom === r.id ? 'var(--leaf)' : 'var(--text-muted)'} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.desc}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Chat Area */}
          <div className="card" style={{ padding: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Circle size={8} fill="var(--leaf)" color="var(--leaf)" />
              {CHAT_ROOMS.find(r => r.id === activeRoom)?.name}
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400, marginLeft: 'auto' }}>{messages.length} messages</span>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 16, maxHeight: 400 }}>
              {chatLoading ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}><Spinner /></div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>No messages yet. Start the conversation!</div>
              ) : (
                messages.map(msg => (
                  <div key={msg.id} style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', alignItems: isMe(msg) ? 'flex-end' : 'flex-start' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 3 }}>
                      {isMe(msg) ? 'You' : msg.senderName} · {formatChatTime(msg.createdAt)}
                    </div>
                    <div style={{
                      background: isMe(msg) ? 'var(--leaf)' : 'var(--bg)',
                      color: isMe(msg) ? '#fff' : 'var(--text-primary)',
                      padding: '8px 14px',
                      borderRadius: isMe(msg) ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                      maxWidth: '70%', fontSize: 13, lineHeight: 1.5, wordBreak: 'break-word',
                    }}>{msg.text}</div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
              <input className="form-input" style={{ flex: 1, margin: 0 }} placeholder="Type a message..." value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={handleKeyDown} />
              <button className="btn btn-primary btn-sm" onClick={sendMessage} disabled={!chatInput.trim() || sending} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 16px' }}>
                <Send size={14} /> Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
