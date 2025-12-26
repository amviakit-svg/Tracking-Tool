import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import DashboardLayout from './layouts/DashboardLayout'
import { jwtDecode } from "jwt-decode"; // Need to install jwt-decode

import Activity from './pages/Activity'
import MeetingTracker from './pages/MeetingTracker'

import Chat from './pages/Chat'
import Calendar from './pages/Calendar'
import UserProfile from './pages/UserProfile'
import Trash from './pages/Trash'

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simulate auth check
    const storedToken = localStorage.getItem('token')
    if (storedToken) setToken(storedToken)
    setIsLoading(false)
  }, [])

  const handleLogin = (newToken) => {
    setToken(newToken)
    localStorage.setItem('token', newToken)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setToken(null)
  }

  if (isLoading) return <div className="flex h-screen items-center justify-center">Loading...</div>

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!token ? <Login onLogin={handleLogin} /> : <Navigate to="/" />} />
        <Route path="/register" element={!token ? <Register /> : <Navigate to="/" />} /> {/* Register switch logic needs slightly different handling with Router, or keep it simple */}

        {/* Protected Routes */}
        <Route path="/" element={token ? <DashboardLayout onLogout={handleLogout} /> : <Navigate to="/login" />}>
          <Route index element={<Navigate to="/activity" replace />} />
          <Route path="activity" element={<Activity />} />
          <Route path="meeting/:meetingId" element={<MeetingTracker />} />
          <Route path="chat" element={<Chat />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="trash" element={<Trash />} />
        </Route>

        <Route path="/admin" element={token ? <AdminDashboard onLogout={handleLogout} /> : <Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
