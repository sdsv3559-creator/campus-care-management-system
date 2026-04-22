import React, { useState, useEffect } from 'react'
import { Megaphone, Calendar } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function NoticeView({ user }) {
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNotices()
  }, [])

  const loadNotices = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/notices?class=${user.class}`)
      const data = await response.json()
      if (data.notices) {
        setNotices(data.notices)
      }
    } catch (error) {
      console.error('Failed to load notices:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Megaphone size={18}/>
          <h2 className="font-semibold text-lg">Notices</h2>
        </div>
        <div className="text-center py-8">Loading notices...</div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Megaphone size={18}/>
        <h2 className="font-semibold text-lg">Notices</h2>
        <span className="badge">{notices.length}</span>
      </div>
      
      {notices.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          No notices available for your class.
        </div>
      ) : (
        <div className="space-y-4">
          {notices.map(notice => (
            <div 
              key={notice.id} 
              className="rounded-2xl ring-1 ring-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1">
                  <h4 className="font-semibold text-lg">{notice.title}</h4>
                  <div className="text-sm text-slate-600 mt-1">
                    By: {notice.author_name}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <Calendar size={12}/>
                    {new Date(notice.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${
                    notice.target_class === 'all' ? 'purple' : 'blue'
                  }`}>
                    {notice.target_class === 'all' ? 'All Classes' : notice.target_class}
                  </span>
                </div>
              </div>
              
              <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                <p className="text-sm whitespace-pre-wrap">{notice.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
