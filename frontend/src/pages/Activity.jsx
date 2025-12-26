import { useState, useEffect } from 'react'
import { Plus, Building2, MoreVertical, FileSpreadsheet, Trash2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

export default function Activity() {
    const [companies, setCompanies] = useState([])
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [newCompany, setNewCompany] = useState({ name: '', description: '' })
    const token = localStorage.getItem('token')
    const navigate = useNavigate()

    useEffect(() => {
        fetchCompanies()
    }, [])

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/companies/`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (response.ok) {
                const data = await response.json()
                setCompanies(data)
            }
        } catch (e) {
            console.error("Failed to fetch companies")
        }
    }

    const handleCreateCompany = async (e) => {
        e.preventDefault()

        try {
            const response = await fetch(`http://${window.location.hostname}:8000/companies/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(newCompany)
            })

            if (response.ok) {
                fetchCompanies() // Refresh list
                setIsModalOpen(false)
                setNewCompany({ name: '', description: '' })
            }
        } catch (e) {
            console.error("Failed to create company")
        }
    }

    const handleCreateMeeting = async (companyId) => {
        const name = prompt("Enter Meeting Name (e.g., Weekly Sync):")
        if (!name) return

        try {
            const response = await fetch(`http://${window.location.hostname}:8000/meetings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name, company_id: companyId })
            })
            if (response.ok) {
                const meeting = await response.json()
                navigate(`/meeting/${meeting.id}`)
            }
        } catch (e) {
            console.error("Failed to create meeting")
        }
    }

    const handleDeleteMeeting = async (meetingId) => {
        if (!confirm("Are you sure you want to delete this meeting? Currently, this action cannot be undone.")) return;

        try {
            const response = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })

            if (response.ok) {
                // Optimistic UI Update: Filter out the deleted meeting locally to avoid full re-fetch delay
                setCompanies(companies.map(c => ({
                    ...c,
                    meetings: (c.meetings || []).filter(m => m.id !== meetingId)
                })))
            } else {
                const err = await response.json()
                alert(err.detail || "Failed to delete meeting")
            }
        } catch (e) {
            console.error("Failed to delete meeting", e)
            alert("Error deleting meeting")
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Activity Dashboard</h1>
                    <p className="text-sm text-gray-500">Manage your companies and tracked meetings</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                    <Plus className="w-5 h-5 mr-2" />
                    Create New Company
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {companies.map((company) => (
                    <motion.div
                        key={company.id}
                        whileHover={{ y: -5 }}
                        className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative group"
                    >
                        <div className="flex items-start justify-between">
                            <div className="p-3 bg-blue-50 rounded-lg">
                                <Building2 className="w-6 h-6 text-blue-600" />
                            </div>
                            {/* Options Menu Placeholder */}
                            <button className="text-gray-400 hover:text-gray-600">
                                <MoreVertical className="w-5 h-5" />
                            </button>
                        </div>

                        <h3 className="mt-4 text-lg font-semibold text-gray-900">{company.name}</h3>
                        <p className="mt-1 text-sm text-gray-500">{company.description}</p>

                        <div className="mt-4 border-t border-gray-100 pt-4">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Meetings</h4>
                                <button
                                    onClick={() => handleCreateMeeting(company.id)}
                                    className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded hover:bg-blue-100 font-medium"
                                >
                                    + Add
                                </button>
                            </div>

                            {company.meetings && company.meetings.length > 0 ? (
                                <div className="space-y-2 max-h-40 overflow-y-auto">
                                    {company.meetings.map(meeting => (
                                        <div
                                            key={meeting.id}
                                            onClick={() => navigate(`/meeting/${meeting.id}`)}
                                            className="flex items-center justify-between p-2 bg-gray-50 rounded-lg hover:bg-blue-50 cursor-pointer group/meeting transition-colors"
                                        >
                                            <span className="text-sm font-medium text-gray-700 truncate">{meeting.name}</span>
                                            <span className="text-xs text-blue-600 opacity-0 group-hover/meeting:opacity-100">Open &rarr;</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-gray-400 italic">No meetings yet.</p>
                            )}
                        </div>

                        <div className="absolute top-6 right-12 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button className="text-green-600 hover:text-green-800" title="Export to Excel">
                                <FileSpreadsheet className="w-5 h-5" />
                            </button>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Create Company Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
                        >
                            <h2 className="text-xl font-semibold mb-4">Create New Company</h2>
                            <form onSubmit={handleCreateCompany}>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Company Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={newCompany.name}
                                            onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Description / Purpose</label>
                                        <textarea
                                            value={newCompany.description}
                                            onChange={(e) => setNewCompany({ ...newCompany, description: e.target.value })}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                                            rows="3"
                                        />
                                    </div>
                                </div>
                                <div className="mt-6 flex justify-end space-x-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg text-sm font-medium"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                                    >
                                        Create Company
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* My Meetings Section (Down Side) */}
            <div className="mt-12 pt-8 border-t border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 mb-4">My Meetings</h2>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Meeting Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created Date</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {companies.flatMap(c => (c.meetings || []).map(m => ({ ...m, companyName: c.name }))).length > 0 ? (
                                companies.flatMap(c => (c.meetings || []).map(m => ({ ...m, companyName: c.name }))).map((meeting) => (
                                    <tr key={meeting.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{meeting.name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{meeting.companyName}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(meeting.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                            <button
                                                onClick={() => navigate(`/meeting/${meeting.id}`)}
                                                className="text-blue-600 hover:text-blue-900 bg-blue-50 px-3 py-1 rounded-full text-xs"
                                            >
                                                Open Tracker
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDeleteMeeting(meeting.id); }}
                                                className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded-full text-xs"
                                                title="Trash Meeting"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-sm text-gray-500">
                                        No meetings created yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
