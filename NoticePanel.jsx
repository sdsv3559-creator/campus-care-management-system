import React, { useState } from 'react'
import { Megaphone, Send } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function NoticePanel({ user, onNoticePosted }) {
  const [form, setForm] = useState(() => ({
    title: '',
    message: '',
    // If HOD, lock to their class; otherwise default to all
    targetClass: user?.role === 'hod' ? user?.class : 'all'
  }))
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!form.title || !form.message) {
      alert('Title and message are required')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_BASE}/api/notices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authorId: user.id,
          role: user.role,
          title: form.title,
          message: form.message,
          // Server enforces HOD -> own class; we also send client-side value accordingly
          targetClass: user.role === 'hod' ? user.class : form.targetClass
        })
      })

      const data = await response.json()

      if (data.success) {
        setForm({ 
          title: '', 
          message: '', 
          targetClass: user.role === 'hod' ? user.class : 'all' 
        })
        alert('Notice posted successfully!')
        if (onNoticePosted) onNoticePosted()
      } else {
        alert('Failed to post notice: ' + (data.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Post notice error:', error)
      alert('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Megaphone size={18}/>
        <h2 className="font-semibold text-lg">Post Notice</h2>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-3">
        <input 
          className="input" 
          name="title"
          placeholder="Notice Title (e.g., Exam Schedule Update)" 
          value={form.title} 
          onChange={handleInputChange}
          required
        />
        
        <textarea 
          className="input" 
          name="message"
          rows="4"
          placeholder="Write your notice message..." 
          value={form.message} 
          onChange={handleInputChange}
          required
        />
        
        {user.role !== 'hod' ? (
          <select 
            className="select" 
            name="targetClass"
            value={form.targetClass} 
            onChange={handleInputChange}
          >
            <option value="all">All Classes</option>
            <option value="CSE">Computer Science Engineering (CSE)</option>
            <option value="DS">Data Science (DS)</option>
            <option value="AI">Artificial Intelligence (AI)</option>
            <option value="EC">Electronics & Communication (EC)</option>
            <option value="Civil">Civil Engineering</option>
            <option value="Mech">Mechanical Engineering</option>
            <option value="EE">Electrical Engineering</option>
            <option value="IT">Information Technology</option>
          </select>
        ) : (
          <div className="text-sm text-slate-600">
            Target class: <span className="font-medium">{user.class}</span>
          </div>
        )}
        
        <button 
          className="btn btn-primary w-full" 
          type="submit"
          disabled={loading}
        >
          <Send size={16} className="mr-2"/>
          {loading ? 'Posting...' : 'Post Notice'}
        </button>
      </form>
      
      <div className="mt-4 text-xs text-slate-500">
        <strong>Note:</strong> Students from the selected class will be able to see this notice.
        {user.role !== 'hod' ? ' Select "All Classes" to make it visible to everyone.' : ' As HOD, your notices go only to your class.'}
      </div>
    </div>
  )
}
