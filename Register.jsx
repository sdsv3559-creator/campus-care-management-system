import React, { useState } from 'react'
import { Shield, UserPlus } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function Register({ onRegister, onSwitchToLogin, userType = 'student', onBackToDashboard }){
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: userType === 'student' ? 'student' : 'hod',
    class: '',
    staffId: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!form.username || !form.email || !form.password) {
      return setError('All fields are required')
    }

    if (form.role === 'student' && !form.class) {
      return setError('Please select your class')
    }
    if (form.role === 'hod') {
      if (!form.class) return setError('HOD must select their class')
      if (!form.staffId) return setError('HOD must enter staff ID')
    }
    if (form.role === 'admin') {
      if (!form.staffId) return setError('Admin must enter staff ID')
    }

    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match')
    }

    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters long')
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(form.email)) {
      return setError('Please enter a valid email address')
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_BASE}/api/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
          role: form.role,
          class: form.class ? String(form.class).toLowerCase() : undefined,
          staffId: form.staffId || undefined
        })
      })

      const data = await response.json()

      if (data.success) {
        alert('Registration successful! Please login with your credentials.')
        onSwitchToLogin()
      } else {
        setError(data.error || 'Registration failed')
      }
    } catch (error) {
      console.error('Registration error:', error)
      setError('Network error. Please try again.')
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
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-indigo-100 via-sky-50 to-white">
      <div className="w-[420px] max-w-[92vw] card">
        <div className="flex items-center gap-3 mb-4">
          <div className="chip"><Shield size={18}/> Campus Care</div>
          <h1 className="font-semibold">
            {userType === 'student' ? 'Student Registration' : 'Maintenance Registration'}
          </h1>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-3">
          <input 
            className="input" 
            name="username"
            placeholder="Username" 
            value={form.username} 
            onChange={handleInputChange}
            required
          />
          
          <input 
            className="input" 
            name="email"
            type="email"
            placeholder="Email Address" 
            value={form.email} 
            onChange={handleInputChange}
            required
          />
          
          {userType === 'maintenance' && (
            <select 
              className="select" 
              name="role"
              value={form.role} 
              onChange={handleInputChange}
              required
            >
              <option value="hod">Head of Department</option>
              <option value="admin">Administrator</option>
            </select>
          )}
          
          {form.role === 'student' && (
            <select 
              className="select" 
              name="class"
              value={form.class} 
              onChange={handleInputChange}
              required
            >
              <option value="">Select Your Class</option>
              <option value="cse">Computer Science Engineering (CSE)</option>
              <option value="datascience">Data Science</option>
              <option value="ec">Electronics & Communication (EC)</option>
              <option value="aiml">Artificial Intelligence & ML (AIML)</option>
              <option value="civil">Civil Engineering</option>
              <option value="mech">Mechanical Engineering</option>
            </select>
          )}

          {userType === 'maintenance' && form.role === 'hod' && (
            <select 
              className="select" 
              name="class"
              value={form.class} 
              onChange={handleInputChange}
              required
            >
              <option value="">Select HOD Class</option>
              <option value="cse">Computer Science Engineering (CSE)</option>
              <option value="datascience">Data Science</option>
              <option value="ec">Electronics & Communication (EC)</option>
              <option value="aiml">Artificial Intelligence & ML (AIML)</option>
              <option value="civil">Civil Engineering</option>
              <option value="mech">Mechanical Engineering</option>
            </select>
          )}

          {userType === 'maintenance' && (
            <input 
              className="input" 
              name="staffId"
              placeholder={form.role === 'admin' ? 'Admin Staff ID' : 'HOD Staff ID'} 
              value={form.staffId} 
              onChange={handleInputChange}
              required={form.role !== 'student'}
            />
          )}
          
          <input 
            type="password" 
            className="input" 
            name="password"
            placeholder="Password (min 6 characters)" 
            value={form.password} 
            onChange={handleInputChange}
            required
          />
          
          <input 
            type="password" 
            className="input" 
            name="confirmPassword"
            placeholder="Confirm Password" 
            value={form.confirmPassword} 
            onChange={handleInputChange}
            required
          />
          
          <button 
            className="btn btn-primary w-full" 
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : (
              <>
                <UserPlus size={16} className="mr-2"/>
                Create Account
              </>
            )}
          </button>
          
          {error && <div className="text-sm text-red-600">{error}</div>}
        </form>
        
        <div className="mt-4 text-center">
          <button 
            className="text-sm text-blue-600 hover:text-blue-800 underline"
            onClick={onSwitchToLogin}
          >
            Already have an account? Sign in
          </button>
        </div>
        
        <div className="mt-2 text-center">
          <button 
            className="text-sm text-slate-500 hover:text-slate-700 underline"
            onClick={onBackToDashboard}
          >
            ← Back to Dashboard
          </button>
        </div>
        
        <div className="mt-4 text-xs text-slate-500">
          <strong>Note:</strong> Choose your role carefully as it determines your access level:
          <br/>• <strong>Student:</strong> Can submit and view their own complaints
          <br/>• <strong>HOD:</strong> Can assign complaints to departments
          <br/>• <strong>Admin:</strong> Can resolve complaints and manage all data
        </div>
      </div>
    </div>
  )
}
