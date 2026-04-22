import React, { useState, useEffect } from 'react'
import { MessageSquare, Eye, EyeOff } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function FeedbackView({ user, selectedClass = 'all' }) {
  const [feedback, setFeedback] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadFeedback()
  }, [selectedClass])

  const loadFeedback = async () => {
    try {
      const cls = selectedClass
      const response = await fetch(`${API_BASE}/api/feedback?role=${user.role}&class=${encodeURIComponent(cls)}`)
      const data = await response.json()
      if (data.feedback) {
        setFeedback(data.feedback)
      }
    } catch (error) {
      console.error('Failed to load feedback:', error)
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (feedbackId) => {
    try {
      const response = await fetch(`${API_BASE}/api/feedback/${feedbackId}/read`, {
        method: 'PUT'
      })
      
      if (response.ok) {
        setFeedback(prev => 
          prev.map(f => f.id === feedbackId ? { ...f, status: 'read' } : f)
        )
      }
    } catch (error) {
      console.error('Failed to mark feedback as read:', error)
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare size={18}/>
          <h2 className="font-semibold text-lg">Student Feedback</h2>
        </div>
        <div className="text-center py-8">Loading feedback...</div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare size={18}/>
        <h2 className="font-semibold text-lg">Student Feedback</h2>
        <span className="badge">{feedback.length}</span>
      </div>
      
      {feedback.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          No feedback received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {feedback.map(f => (
            <div 
              key={f.id} 
              className={`rounded-2xl ring-1 ring-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition ${
                f.status === 'unread' ? 'ring-blue-300 bg-blue-50' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1">
                  <h4 className="font-semibold text-lg">{f.title}</h4>
                  <div className="text-sm text-slate-600 mt-1">
                    From: {f.student_name} ({f.student_class})
                  </div>
                  <div className="text-xs text-slate-500">
                    {new Date(f.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${f.status === 'unread' ? 'blue' : 'gray'}`}>
                    {f.status}
                  </span>
                  {f.status === 'unread' && (
                    <button 
                      className="btn btn-sm btn-ghost"
                      onClick={() => markAsRead(f.id)}
                      title="Mark as read"
                    >
                      <Eye size={16}/>
                    </button>
                  )}
                </div>
              </div>
              
              <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                <p className="text-sm">{f.message}</p>
              </div>
              
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span className="chip">Class: {f.student_class}</span>
                <span className="chip">Email: {f.student_email}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
