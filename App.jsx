import React, { useMemo, useState, useEffect } from 'react'
import { LogOut, Send, CircleAlert, BarChart3, CheckCircle2, Mail, Users2, ArrowRight, ClipboardList, Shield } from 'lucide-react'
import { getDB, setDB, nowISO } from '../lib/store'
import Dashboard from './Dashboard'
import Login from './Login'
import Register from './Register'
import FeedbackPanel from './FeedbackPanel'
import NoticePanel from './NoticePanel'
import FeedbackView from './FeedbackView'
import NoticeView from './NoticeView'

const EMAIL_BASE = import.meta.env.VITE_EMAIL_BASE || 'http://localhost:4000'

export default function App(){
  const [user, setUser] = useState(null)
  const [db, setDbState] = useState(getDB())
  const [showDashboard, setShowDashboard] = useState(true)
  const [showRegister, setShowRegister] = useState(false)
  const [userType, setUserType] = useState('student')
  const [complaints, setComplaints] = useState([])
  const [selectedClass, setSelectedClass] = useState('all')

  const setDb = (fn) => {
    const next = typeof fn === 'function' ? fn(db) : fn
    setDB(next); setDbState(getDB())
  }

  // Load complaints when user logs in
  useEffect(() => {
    if (user) {
      loadComplaints()
    }
  }, [user, selectedClass])

  const loadComplaints = async () => {
    try {
      const classParam = user.role === 'student' ? (user.class || '') : (user.role === 'hod' ? (user.class || '') : selectedClass)
      const url = `${EMAIL_BASE}/api/complaints/${user.id}?role=${user.role}&class=${classParam}`
      const response = await fetch(url)
      const data = await response.json()
      if (data.complaints) {
        setComplaints(data.complaints)
      }
    } catch (error) {
      console.error('Failed to load complaints:', error)
    }
  }

  const handleSwitchToRegister = () => setShowRegister(true)
  const handleSwitchToLogin = () => setShowRegister(false)
  
  const handleSelectStudent = () => {
    setUserType('student')
    setShowDashboard(false)
    setShowRegister(false)
  }
  
  const handleSelectMaintenance = () => {
    setUserType('maintenance')
    setShowDashboard(false)
    setShowRegister(false)
  }
  
  const handleBackToDashboard = () => {
    setShowDashboard(true)
    setShowRegister(false)
    setUser(null)
  }

  if(showDashboard) {
    return <Dashboard onSelectStudent={handleSelectStudent} onSelectMaintenance={handleSelectMaintenance} />
  }

  if(!user) {
    return showRegister ? 
      <Register 
        onRegister={setUser} 
        onSwitchToLogin={handleSwitchToLogin} 
        userType={userType}
        onBackToDashboard={handleBackToDashboard}
      /> :
      <Login 
        onLogin={setUser} 
        onSwitchToRegister={handleSwitchToRegister}
        onBackToDashboard={handleBackToDashboard}
      />
  }

  const logout = () => {
    setUser(null)
    setShowDashboard(true)
    setShowRegister(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-sky-50">
      <header className="sticky top-0 z-10 backdrop-blur bg-white/75 ring-1 ring-slate-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between p-3">
          <div className="flex items-center gap-3">
            <div className="chip"><Shield size={18}/> Campus Care</div>
            <span className="text-sm text-slate-500">
              Role: <b className="capitalize">{user.role}</b>
              {user.role === 'hod' && (
                <> <span className="mx-1">•</span> Class: <b className="capitalize">{(user.class || '').replace(/_/g,' ')}</b></>
              )}
            </span>
          </div>
          <button className="btn btn-ghost" onClick={logout}><LogOut className="mr-2" size={18}/>Logout</button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 grid md:grid-cols-3 gap-4">
        <div className="md:col-span-2 space-y-4">
          {user.role === 'student' && (
            <>
              <StudentPanel user={user} complaints={complaints} onComplaintAdded={loadComplaints}/>
              <FeedbackPanel user={user}/>
            </>
          )}
          {user.role === 'hod' && (
            <>
              {/* HOD sees only their own class; no class filter */}
              <HodPanel user={user} complaints={complaints} onComplaintUpdated={loadComplaints}/>
              <NoticePanel user={user}/>
              <FeedbackView user={user} selectedClass={user.class}/>
              <PendingStudentsPanel user={user} selectedClass={user.class}/>
              <ApprovedStudentsPanel user={user} selectedClass={user.class}/>
            </>
          )}
          {user.role === 'admin' && (
            <>
              <ClassFilter selectedClass={selectedClass} setSelectedClass={setSelectedClass}/>
              <AdminPanel user={user} complaints={complaints} onComplaintUpdated={loadComplaints}/>
              <NoticePanel user={user}/>
              <FeedbackView user={user} selectedClass={selectedClass}/>
              <PendingStudentsPanel user={user} selectedClass={selectedClass}/>
              <ApprovedStudentsPanel user={user} selectedClass={selectedClass}/>
            </>
          )}
        </div>
        <div className="space-y-4">
          <TipsCard/>
          <StatsCard complaints={complaints}/>
          {user.role === 'student' && <NoticeView user={user}/>}
        </div>
      </main>
    </div>
  )
}

function TipsCard(){
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 size={18}/><h3 className="font-semibold">Judges like…</h3>
      </div>
      <ul className="space-y-2 text-sm text-slate-600">
        <li>• Clear status timeline</li>
        <li>• Priority-based routing</li>
        <li>• Transparency for students</li>
        <li>• One-click resolve with mail</li>
      </ul>
    </div>
  )
}

function StatsCard({complaints}){
  const stats = useMemo(()=>{
    const total = complaints.length
    const open = complaints.filter(c=>c.status!=='Resolved').length
    const urgent = complaints.filter(c=>c.priority==='Urgent').length
    return { total, open, urgent }
  },[complaints])
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-3"><ClipboardList size={18}/><h3 className="font-semibold">Quick Stats</h3></div>
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center p-3 rounded-xl bg-indigo-50">
          <div className="text-2xl font-bold">{stats.total}</div>
          <div className="text-xs text-slate-600">Total</div>
        </div>
        <div className="text-center p-3 rounded-xl bg-amber-50">
          <div className="text-2xl font-bold">{stats.urgent}</div>
          <div className="text-xs text-slate-600">Urgent</div>
        </div>
        <div className="text-center p-3 rounded-xl bg-sky-50">
          <div className="text-2xl font-bold">{stats.open}</div>
          <div className="text-xs text-slate-600">Open</div>
        </div>
      </div>
    </div>
  )
}

function StudentPanel({user, complaints, onComplaintAdded}){
  const [form, setForm] = React.useState({ title:'', type:'Classroom', location:'', priority:'Normal', details:'', class: user.class || '' })
  const [loading, setLoading] = React.useState(false)
  
  const submit = async () => {
    if(!form.title) return alert('Title required')
    setLoading(true)
    
    try {
      const response = await fetch(`${EMAIL_BASE}/api/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: user.id,
          title: form.title,
          type: form.type,
          location: form.location,
          priority: form.priority,
          details: form.details,
          class: form.class
        })
      })

      const data = await response.json()
      
      if (data.success) {
        setForm({ title:'', type:'Hostel', location:'', priority:'Normal', details:'', class: user.class || '' })
    alert('Complaint submitted! You will get mail updates.')
        onComplaintAdded()
      } else {
        alert('Failed to submit complaint: ' + (data.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Submit complaint error:', error)
      alert('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4"><CircleAlert size={18}/><h2 className="font-semibold text-lg">Raise Complaint</h2></div>
      <div className="grid md:grid-cols-2 gap-3">
        <input className="input" placeholder="Title (e.g., Wi‑Fi down in Hostel)" value={form.title} onChange={e=>setForm({...form, title:e.target.value})}/>
        <select className="select" value={form.type} onChange={e=>setForm({...form, type:e.target.value})}>
          <option>Classroom</option><option>Lab</option><option>Library</option>
        </select>
        <input className="input" placeholder="Location (Room/Building)" value={form.location} onChange={e=>setForm({...form, location:e.target.value})}/>
        <select className="select" value={form.priority} onChange={e=>setForm({...form, priority:e.target.value})}>
          <option>Normal</option><option>Urgent</option>
        </select>
        <textarea className="input md:col-span-2" rows="3" placeholder="Details" value={form.details} onChange={e=>setForm({...form, details:e.target.value})}/>
        <div className="md:col-span-2 flex items-center gap-2">
          <span className="text-sm text-slate-600">Class:</span>
          <span className="badge">{form.class}</span>
        </div>
      </div>
      <div className="mt-3 flex gap-3">
        <button 
          className="btn btn-primary" 
          onClick={submit}
          disabled={loading}
        >
          <Send size={16} className="mr-2"/>
          {loading ? 'Submitting...' : 'Submit'}
        </button>
        <span className={"badge " + (form.priority==='Urgent'?'red':'amber')}>{form.priority}</span>
      </div>

      <h3 className="mt-6 mb-2 font-semibold">My Complaints</h3>
      <ComplaintList list={complaints}/>
    </div>
  )
}

function HodPanel({user, complaints, onComplaintUpdated}){
  const list = complaints.filter(c=>c.status==='Submitted' || c.status==='Assigned')

  const markSolved = async (id) => {
    try {
      const response = await fetch(`${EMAIL_BASE}/api/complaints/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'Resolved',
          action: 'Marked resolved by HOD'
        })
      })
      const data = await response.json()
      if (data.success) {
        onComplaintUpdated()
        alert('Complaint marked as solved.')
      } else {
        alert('Failed to mark solved: ' + (data.error || 'Unknown error'))
      }
    } catch (e) {
      console.error(e)
      alert('Network error. Please try again.')
    }
  }
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4"><Users2 size={18}/><h2 className="font-semibold text-lg">HOD Queue</h2></div>
      <ComplaintList list={list} actions={(c)=> (
        c.status!=='Resolved' && (
          <button className="btn btn-primary" onClick={()=>markSolved(c.id)}>
            <CheckCircle2 size={16} className="mr-2"/>Mark Solved
          </button>
        )
      )}/>
    </div>
  )
}

function AdminPanel({user, complaints, onComplaintUpdated}){
  const resolve = async (id) => {
    try {
      // First update the complaint status
      const response = await fetch(`${EMAIL_BASE}/api/complaints/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'Resolved',
          action: 'Marked resolved by Admin'
        })
      })

      const data = await response.json()
      
      if (data.success) {
        // Find the resolved complaint for email details
        const resolvedComplaint = complaints.find(c => c.id === id)
        
    // Send email notification via backend
    try {
      await fetch(`${EMAIL_BASE}/api/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
              to: resolvedComplaint.student_email,
          subject: `Complaint #${resolvedComplaint.id} Resolved`,
              html: `<p>Hello ${resolvedComplaint.student_name},</p>
<p>Your complaint <b>#${resolvedComplaint.id}</b> has been <b>resolved</b>.</p>
<p><b>Title:</b> ${resolvedComplaint.title}<br/>
<b>Location:</b> ${resolvedComplaint.location}<br/>
<b>Assignee:</b> ${resolvedComplaint.assignee}</p>
<p>— Campus Care</p>`
        })
      })
      alert('Resolution mail sent to student.')
    } catch (e) {
      console.error(e)
      alert('Could not send email (server offline). Resolution saved locally.')
        }
        
        onComplaintUpdated()
      } else {
        alert('Failed to resolve complaint: ' + (data.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Resolve complaint error:', error)
      alert('Network error. Please try again.')
    }
  }
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4"><Mail size={18}/><h2 className="font-semibold text-lg">Admin Dashboard</h2></div>
      <ComplaintList list={complaints} actions={(c)=> c.status!=='Resolved' && (
        <button className="btn btn-primary" onClick={()=>resolve(c.id)}><CheckCircle2 size={16} className="mr-2"/>Mark Solved</button>
      )}/>
    </div>
  )
}

function ComplaintList({list, actions}){
  if(!list.length) return <div className="text-sm text-slate-500">No complaints yet.</div>
  return (
    <div className="space-y-3">
      {list.map(c=> (
        <div key={c.id} className="rounded-2xl ring-1 ring-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={"badge "+(c.priority==='Urgent'?'red':'amber')}>{c.priority}</span>
              <h4 className="font-semibold">{c.title}</h4>
            </div>
            <div className="text-xs text-slate-500">#{c.id} • {new Date(c.created_at || c.createdAt).toLocaleString()}</div>
          </div>
          <div className="mt-1 text-sm text-slate-600">{c.type} • {c.location}</div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="chip">Status: <b>{c.status}</b></span>
            {c.assignee && c.assignee !== 'Unassigned' && (
              <span className="chip">Assignee: <b>{c.assignee}</b></span>
            )}
            {c.class && <span className="chip">Class: <b>{c.class}</b></span>}
            {c.student_class && <span className="chip">Student: <b>{c.student_class}</b></span>}
          </div>
          <Timeline items={c.timeline}/>
          <div className="mt-3">{actions && actions(c)}</div>
        </div>
      ))}
    </div>
  )
}

function Timeline({items}){
  return (
    <div className="mt-3 pl-2 border-l-2 border-dashed border-slate-200">
      {items.map((t, i)=> (
        <div key={i} className="ml-3 text-xs text-slate-600 flex items-start gap-2 py-1">
          <ArrowRight size={14}/>
          <span>
            {(() => {
              const when = t.at || t.created_at
              const txt = t.text || t.action_text
              const d = when ? new Date(when) : null
              const isValid = d && !isNaN(d.getTime())
              return `${isValid ? d.toLocaleString() + ' — ' : ''}${txt || ''}`
            })()}
          </span>
        </div>
      ))}
    </div>
  )
}

function ClassFilter({selectedClass, setSelectedClass}){
  const options = ['all','cse','datascience','ec','aiml','civil','mech']
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-2"><Shield size={16}/><h3 className="font-semibold">Class Filter</h3></div>
      <select className="select" value={selectedClass} onChange={e=>setSelectedClass(e.target.value)}>
        {options.map(o=> <option key={o} value={o}>{o==='all'?'All Classes':o.toUpperCase()}</option>)}
      </select>
    </div>
  )
}

function PendingStudentsPanel({ user, selectedClass = 'all' }){
  const [loading, setLoading] = React.useState(true)
  const [students, setStudents] = React.useState([])

  const load = async () => {
    try {
      setLoading(true)
      // HOD sees only their own class; Admin can filter by selectedClass
      const cls = user.role === 'hod' ? (user.class || '') : selectedClass
      const res = await fetch(`${EMAIL_BASE}/api/students/pending?class=${encodeURIComponent(cls)}`)
      const data = await res.json()
      setStudents(data.students || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(()=>{ load() },[])

  const approve = async (id) => {
    try {
      await fetch(`${EMAIL_BASE}/api/students/${id}/approve`, { method: 'PUT' })
      await load()
      alert('Student approved.')
    } catch (e) {
      console.error(e)
      alert('Could not approve student')
    }
  }

  const removeStudent = async (id) => {
    if(!confirm('Remove this student?')) return
    try {
      await fetch(`${EMAIL_BASE}/api/students/${id}`, { method: 'DELETE' })
      await load()
    } catch (e) {
      console.error(e)
      alert('Could not remove student')
    }
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4"><Users2 size={18}/><h2 className="font-semibold text-lg">Pending Students</h2></div>
      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : students.length === 0 ? (
        <div className="text-sm text-slate-500">No pending students.</div>
      ) : (
        <div className="space-y-3">
          {students.map(s=> (
            <div key={s.id} className="rounded-2xl ring-1 ring-slate-200 bg-white p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold">{s.username}</div>
                <div className="text-xs text-slate-600">{s.email} {s.class && `• ${s.class}`}</div>
                {s.created_at && <div className="text-xs text-slate-400">Registered: {new Date(s.created_at).toLocaleString()}</div>}
              </div>
              <div className="flex items-center gap-2">
                <button className="btn btn-primary" onClick={()=>approve(s.id)}>Approve</button>
                <button className="btn btn-ghost" onClick={()=>removeStudent(s.id)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ApprovedStudentsPanel({ user, selectedClass = 'all' }){
  const [loading, setLoading] = React.useState(true)
  const [students, setStudents] = React.useState([])

  const load = async () => {
    try {
      setLoading(true)
      const cls = user.role === 'hod' ? (user.class || '') : selectedClass
      const res = await fetch(`${EMAIL_BASE}/api/students/approved?class=${encodeURIComponent(cls)}`)
      const data = await res.json()
      setStudents(data.students || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(()=>{ load() },[selectedClass])

  const removeStudent = async (id) => {
    if(!confirm('Remove this approved student?')) return
    try {
      await fetch(`${EMAIL_BASE}/api/students/${id}`, { method: 'DELETE' })
      await load()
    } catch (e) {
      console.error(e)
      alert('Could not remove student')
    }
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4"><Users2 size={18}/><h2 className="font-semibold text-lg">Approved Students</h2></div>
      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : students.length === 0 ? (
        <div className="text-sm text-slate-500">No approved students.</div>
      ) : (
        <div className="space-y-3">
          {students.map(s=> (
            <div key={s.id} className="rounded-2xl ring-1 ring-slate-200 bg-white p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold">{s.username}</div>
                <div className="text-xs text-slate-600">{s.email} {s.class && `• ${s.class}`}</div>
                {s.created_at && <div className="text-xs text-slate-400">Registered: {new Date(s.created_at).toLocaleString()}</div>}
              </div>
              <div className="flex items-center gap-2">
                <button className="btn btn-ghost" onClick={()=>removeStudent(s.id)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
