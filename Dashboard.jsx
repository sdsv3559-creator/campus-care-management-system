import React from 'react'
import { Shield, Users, Wrench, Building2 } from 'lucide-react'

export default function Dashboard({ onSelectStudent, onSelectMaintenance }) {
  return (
    <div className="relative min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* College Building Background Image */}
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="w-full h-full bg-cover bg-center bg-no-repeat opacity-25"
          style={{
            backgroundImage: `url('/campus-bg.jpg')`
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-white/70"></div>
      </div>
      
      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header Section with College Info */}
        <div className="bg-white/95 backdrop-blur-sm border-b border-slate-200 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="text-center">
              <h1 className="text-3xl font-bold text-slate-800 mb-2">Vivekananda College of Engineering & Technology</h1>
              <p className="text-lg text-slate-600 font-medium">Campus Care Management System</p>
            </div>
          </div>
        </div>
        
        {/* Dashboard Content */}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl">
            <div className="text-center mb-10">
              <h2 className="text-4xl font-bold text-slate-800 mb-3">Welcome to Campus Care</h2>
              <p className="text-xl text-slate-600 mb-6">Choose your access type to continue</p>
              <div className="w-32 h-1 bg-gradient-to-r from-green-500 to-blue-500 mx-auto rounded-full"></div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-10">
              {/* Maintenance Option */}
              <div 
                className="card cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white/90 backdrop-blur-sm border border-green-200 hover:border-green-300"
                onClick={onSelectMaintenance}
              >
                <div className="flex flex-col items-center p-10">
                  <div className="w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mb-8 shadow-lg">
                    <Wrench size={48} className="text-green-600"/>
                  </div>
                  <h3 className="text-3xl font-semibold text-slate-800 mb-4">Maintenance</h3>
                  <p className="text-slate-600 text-center leading-relaxed mb-6 text-lg">
                    Admin & HOD: Manage complaints, notices, student approvals, and feedback
                  </p>
                  <div className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 rounded-full shadow-lg">
                    <span className="text-white font-semibold text-lg">Administrative Access</span>
                  </div>
                </div>
              </div>

              {/* Student Option */}
              <div 
                className="card cursor-pointer hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white/90 backdrop-blur-sm border border-blue-200 hover:border-blue-300"
                onClick={onSelectStudent}
              >
                <div className="flex flex-col items-center p-10">
                  <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mb-8 shadow-lg">
                    <Users size={48} className="text-blue-600"/>
                  </div>
                  <h3 className="text-3xl font-semibold text-slate-800 mb-4">Student</h3>
                  <p className="text-slate-600 text-center leading-relaxed mb-6 text-lg">
                    Submit complaints, send feedback, and view class notices
                  </p>
                  <div className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full shadow-lg">
                    <span className="text-white font-semibold text-lg">Student Access</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-12 text-center">
              <div className="inline-flex items-center gap-3 px-6 py-4 bg-white/80 backdrop-blur-sm rounded-full shadow-lg border border-slate-200">
                <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-blue-500 rounded-full"></div>
                <span className="text-slate-700 font-medium">
                  <strong>Note:</strong> Students can only access student features, while Maintenance includes HOD and Admin roles.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
