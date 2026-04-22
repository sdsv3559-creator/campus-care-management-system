import React, { useState } from 'react'
import { MessageSquare, Send } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function FeedbackPanel({ user, onFeedbackSubmitted }) {
  const [form, setForm] = useState({
    title: '',
    message: '',
    class: user.class || ''
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!form.title || !form.message) {
      alert('Title and message are required')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_BASE}/api/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: user.id,
          title: form.title,
          message: form.message,
          class: form.class
        })
      })

      const data = await response.json()

      if (data.success) {
        setForm({ title: '', message: '', class: user.class || '' })
        alert('Feedback submitted successfully!')
        if (onFeedbackSubmitted) onFeedbackSubmitted()
      } else {
        alert('Failed to submit feedback: ' + (data.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Submit feedback error:', error)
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
        <MessageSquare size={18}/>
        <h2 className="font-semibold text-lg">Send Feedback</h2>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-3">
        <input 
          className="input" 
          name="title"
          placeholder="Feedback Title (e.g., Library Hours Suggestion)" 
          value={form.title} 
          onChange={handleInputChange}
          required
        />
        
        <textarea 
          className="input" 
          name="message"
          rows="4"
          placeholder="Describe your feedback, suggestions, or concerns..." 
          value={form.message} 
          onChange={handleInputChange}
          required
        />
        
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">Class:</span>
          <span className="badge">{form.class}</span>
        </div>
        
        <button 
          className="btn btn-primary w-full" 
          type="submit"
          disabled={loading}
        >
          <Send size={16} className="mr-2"/>
          {loading ? 'Submitting...' : 'Submit Feedback'}
        </button>
      </form>
      
      <div className="mt-4 text-xs text-slate-500">
        <strong>Note:</strong> Your feedback will be sent to administrators and HOD. 
        They can mark it as read and respond accordingly.
      </div>
    </div>
  )
}
