import { motion } from 'framer-motion'
import { LayoutDashboard, MessageSquare, Calendar as CalendarIcon, LogOut, Shield, Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { useState, useEffect } from 'react'

const initialMenuItems = [
    { icon: LayoutDashboard, label: 'Activity', path: '/activity', color: 'text-blue-500' },
    { icon: MessageSquare, label: 'Chat', path: '/chat', color: 'text-green-500' },
    { icon: CalendarIcon, label: 'Calendar', path: '/calendar', color: 'text-purple-500' },
]

export default function Sidebar({ onLogout }) {
    const [isAdmin, setIsAdmin] = useState(false)
    const token = localStorage.getItem('token')

    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const response = await fetch(`http://${window.location.hostname}:8000/users/me`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
                if (response.ok) {
                    const user = await response.json()
                    setIsAdmin(user.is_superuser)
                }
            } catch (e) { }
        }
        if (token) checkAdmin()
    }, [token])

    const menuItems = [...initialMenuItems]
    if (isAdmin) {
        menuItems.push({ icon: Shield, label: 'Admin Portal', path: '/admin', color: 'text-red-500' })
    }

    return (
        <motion.div
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="h-screen w-64 bg-white border-r border-gray-100 flex flex-col shadow-xl z-20"
        >
            <div className="p-8 pb-4 border-b border-gray-50">
                <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-blue-800">
                    TrackMaster
                </h1>
                <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider">Professional Suite</p>
            </div>

            <nav className="flex-1 px-4 py-8 space-y-4">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                            clsx(
                                "group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 relative",
                                isActive
                                    ? "bg-blue-50 text-blue-700 shadow-sm"
                                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                            )
                        }
                    >
                        {({ isActive }) => (
                            <>
                                {isActive && (
                                    <motion.div
                                        layoutId="activeTab"
                                        className="absolute left-0 w-1 h-8 bg-blue-600 rounded-r-full"
                                    />
                                )}
                                <item.icon
                                    className={clsx(
                                        "mr-4 h-5 w-5 transition-transform duration-200 group-hover:scale-110",
                                        isActive ? "text-blue-600" : "text-gray-400 group-hover:text-blue-500"
                                    )}
                                />
                                <span className="relative">{item.label}</span>
                                {isActive && (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="absolute right-4 w-1.5 h-1.5 rounded-full bg-blue-600"
                                    />
                                )}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            <div className="p-4 border-t border-gray-50 space-y-2">
                <NavLink
                    to="/trash"
                    className={({ isActive }) =>
                        clsx(
                            "flex items-center w-full px-4 py-2 text-sm font-medium rounded-lg transition-colors",
                            isActive ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                        )
                    }
                >
                    <Settings className="mr-3 h-5 w-5" />
                    Settings (Trash)
                </NavLink>
                <button
                    onClick={onLogout}
                    className="flex items-center w-full px-4 py-2 text-sm font-medium text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                >
                    <LogOut className="mr-3 h-5 w-5" />
                    Logout
                </button>
            </div>
        </motion.div>
    )
}
