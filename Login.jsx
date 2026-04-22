import React, { useState } from 'react'
import emailjs from '@emailjs/browser'
import { Shield, LogIn } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function Login({ onLogin, onSwitchToRegister, onBackToDashboard }){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [otpStep, setOtpStep] = useState('email') // 'email' | 'code' | 'reset'
  const [otpCode, setOtpCode] = useState('')
  const [newPw, setNewPw] = useState('')
  const [newPw2, setNewPw2] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(0)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!email || !password) {
      setError('Email and password are required')
      setLoading(false)
      return
    }

    try {
      const response = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password
        })
      })

      const data = await response.json()

      if (data.success) {
        onLogin(data.user)
      } else {
        setError(data.error || 'Login failed')
      }
    } catch (error) {
      console.error('Login error:', error)
      setError('Network error. Please check if the server is running.')
    } finally {
      setLoading(false)
    }
  }

  async function handleForgot(e){
    e.preventDefault()
    if(!forgotEmail) return
    try {
      const res = await fetch(`${API_BASE}/api/password/otp/start`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      })
      const details = await res.json()
      if(details && details.ok){
        // Send OTP via EmailJS template expecting {{otp}}
        if (details.to_email && details.otp) {
          await emailjs.send(
            import.meta.env.VITE_EMAILJS_SERVICE_ID,
            import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
            {
              to_email: details.to_email,
              to_name: details.to_name || 'User',
              otp: details.otp,
              app_name: 'Campus Care'
            },
            { publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY }
          )
        }
        setOtpStep('code')
        setSecondsLeft(60)
        const timer = setInterval(()=>{
          setSecondsLeft(prev=>{
            if(prev<=1){ clearInterval(timer); return 0 }
            return prev-1
          })
        },1000)
        return
      }
      alert('If the email exists, an OTP was sent.')
    } catch {
      alert('Please try again later')
    }
  }

  async function verifyOtp(e){
    e.preventDefault()
    if(!otpCode) return
    if(secondsLeft === 0){
      return alert('OTP expired. Please resend.')
    }
    setOtpStep('reset')
  }

  async function submitNewPassword(e){
    e.preventDefault()
    if(newPw.length < 6) return alert('Password must be at least 6 characters')
    if(newPw !== newPw2) return alert('Passwords do not match')
    try {
      const res = await fetch(`${API_BASE}/api/password/otp/verify`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, otp: otpCode, newPassword: newPw })
      })
      const data = await res.json()
      if(data && data.ok){
        alert('Password updated. Please sign in.')
        setShowForgot(false)
        setForgotEmail(''); setOtpStep('email'); setOtpCode(''); setNewPw(''); setNewPw2('')
      } else {
        alert(data.error || 'Failed to reset password')
      }
    } catch {
      alert('Please try again later')
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-indigo-100 via-sky-50 to-white">
      <div className="w-[420px] max-w-[92vw] card">
        <div className="flex items-center gap-3 mb-4">
          <div className="chip"><Shield size={18}/> Campus Care</div>
          <h1 className="font-semibold">Sign in</h1>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input 
            className="input" 
            placeholder="Email Address" 
            value={email} 
            onChange={e=>setEmail(e.target.value)}
            type="email"
            required
          />
          <input 
            type="password" 
            className="input" 
            placeholder="Password" 
            value={password} 
            onChange={e=>setPassword(e.target.value)}
            required
          />
          <button 
            className="btn btn-primary w-full" 
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing In...' : (
              <>
                <LogIn size={16} className="mr-2"/>
                Sign In
              </>
            )}
          </button>
          {error && <div className="text-sm text-red-600">{error}</div>}
        </form>
        
        <div className="mt-3 flex items-center justify-between">
          <button 
            className="text-sm text-blue-600 hover:text-blue-800 underline"
            onClick={onSwitchToRegister}
          >
            Create account
          </button>
          <button 
            className="text-sm text-slate-600 hover:text-slate-800 underline"
            onClick={()=>setShowForgot(true)}
          >
            Forgot password?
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
        
        {showForgot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-[420px] max-w-[92vw] rounded-2xl bg-white p-4 ring-1 ring-slate-200 shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <div className="font-semibold">Reset your password</div>
                <button className="text-sm text-slate-500 hover:text-slate-700" onClick={()=>setShowForgot(false)}>Close</button>
              </div>
              {otpStep === 'email' && (
                <form onSubmit={handleForgot} className="flex gap-2">
                  <input className="input flex-1" type="email" placeholder="Enter registered email" value={forgotEmail} onChange={e=>setForgotEmail(e.target.value)} required/>
                  <button className="btn" type="submit">Send OTP</button>
                </form>
              )}
              {otpStep === 'code' && (
                <form onSubmit={verifyOtp} className="flex gap-2 mt-2">
                  <input className="input flex-1" placeholder="Enter 6-digit OTP" value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,''))} maxLength={6} required/>
                  <button className="btn" type="submit" disabled={secondsLeft===0}>Verify</button>
                </form>
              )}
              {otpStep === 'code' && (
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                  <span>{secondsLeft>0 ? `OTP expires in ${secondsLeft}s` : 'OTP expired'}</span>
                  <button className="text-blue-600 hover:text-blue-800 underline" onClick={handleForgot}>Resend OTP</button>
                </div>
              )}
              {otpStep === 'reset' && (
                <form onSubmit={submitNewPassword} className="space-y-2 mt-2">
                  <input className="input w-full" type="password" placeholder="New password" value={newPw} onChange={e=>setNewPw(e.target.value)} required/>
                  <input className="input w-full" type="password" placeholder="Confirm password" value={newPw2} onChange={e=>setNewPw2(e.target.value)} required/>
                  <button className="btn w-full" type="submit">Set new password</button>
                </form>
              )}
              <div className="text-xs text-slate-500 mt-2">We send an OTP to your registered email. Enter it, then set a new password.</div>
            </div>
          </div>
        )}

        <div className="mt-4 text-xs text-slate-500">
          <strong>Note:</strong> Use your registered email and password to login.
          If you don't have an account, please register first.
        </div>
      </div>
    </div>
  )
}