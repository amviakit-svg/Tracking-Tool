import { Outlet, Link } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'

export default function DashboardLayout({ onLogout }) {
    const [user, setUser] = useState(null)
    const token = localStorage.getItem('token')

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await fetch(`http://${window.location.hostname}:8000/users/me`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
                if (response.ok) {
                    const data = await response.json()
                    setUser(data)
                } else if (response.status === 401) {
                    onLogout() // Auto-logout on 401
                }
            } catch (e) {
                console.error("Failed to fetch user", e)
            }
        }
        if (token) fetchUser()
    }, [token])

    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden">
            <Sidebar onLogout={onLogout} />

            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Header PlaceHolder - Can be a separate component */}
                <header className="bg-white shadow-sm z-10 h-16 flex items-center justify-between px-8">
                    <h2 className="text-xl font-semibold text-gray-800">
                        {/* Dynamic Title can go here */}
                        Dashboard
                    </h2>
                    <div className="flex items-center space-x-4">
                        {/* User Profile Dropdown Placeholder */}
                        <Link to="/profile" className="flex items-center space-x-2 cursor-pointer hover:opacity-80 transition-opacity">
                            {user && user.profile_image ? (
                                <img
                                    src={`http://${window.location.hostname}:8000/${user.profile_image}`}
                                    alt="Profile"
                                    className="w-8 h-8 rounded-full object-cover border border-blue-200"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
                                    {user ? user.username[0].toUpperCase() : 'U'}
                                </div>
                            )}
                            <span className="text-sm font-medium text-gray-700">
                                {user ? (user.full_name || user.username) : 'Loading...'}
                            </span>
                        </Link>
                    </div>
                </header>

                <main className="flex-1 overflow-x-hidden overflow-y-auto p-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="h-full"
                    >
                        <Outlet />
                    </motion.div>
                </main>
            </div>
        </div>
    )
}
