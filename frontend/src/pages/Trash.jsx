import { useState, useEffect } from 'react'
import { ArrowLeft, RefreshCw, Trash2, Home, RotateCcw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function Trash() {
    const navigate = useNavigate()
    const [deletedMeetings, setDeletedMeetings] = useState([])
    const [loading, setLoading] = useState(true)
    const token = localStorage.getItem('token')

    useEffect(() => {
        fetchTrash()
    }, [])

    const fetchTrash = async () => {
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/trash/meetings`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                const data = await res.json()
                setDeletedMeetings(data)
            }
        } catch (e) {
            console.error("Failed to fetch trash", e)
        } finally {
            setLoading(false)
        }
    }

    const handleRestore = async (id) => {
        if (!confirm("Restore this meeting?")) return
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/trash/meetings/${id}/restore`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                setDeletedMeetings(deletedMeetings.filter(m => m.id !== id))
                alert("Meeting Restored")
            }
        } catch (e) { console.error(e) }
    }

    const handleDeletePermanent = async (id) => {
        if (!confirm("PERMANENTLY DELETE this meeting? This cannot be undone.")) return
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/trash/meetings/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                setDeletedMeetings(deletedMeetings.filter(m => m.id !== id))
                alert("Meeting Permanently Deleted")
            }
        } catch (e) { console.error(e) }
    }

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                    <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-700">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center">
                        <Trash2 className="w-6 h-6 mr-2 text-red-500" /> Recycle Bin
                    </h1>
                </div>
            </div>

            {loading ? <div>Loading...</div> : (
                <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Meeting Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Deleted Date</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {deletedMeetings.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="px-6 py-8 text-center text-gray-500">Trash is empty.</td>
                                </tr>
                            ) : deletedMeetings.map(m => (
                                <tr key={m.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{m.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {m.deleted_at ? new Date(m.deleted_at).toLocaleDateString() : "Unknown"}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <button
                                            onClick={() => handleRestore(m.id)}
                                            className="text-green-600 hover:text-green-900 bg-green-50 px-3 py-1 rounded-full text-xs flex items-center inline-flex"
                                        >
                                            <RotateCcw className="w-3 h-3 mr-1" /> Restore
                                        </button>
                                        <button
                                            onClick={() => handleDeletePermanent(m.id)}
                                            className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded-full text-xs flex items-center inline-flex"
                                        >
                                            <Trash2 className="w-3 h-3 mr-1" /> Permanent Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
