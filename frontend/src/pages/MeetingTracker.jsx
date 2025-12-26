import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Save, Download, Share2, Upload, X, Trash2, Filter, MoreVertical, History, Settings, Eye, EyeOff, Lock, Unlock, Pin, PinOff } from 'lucide-react'

export default function MeetingTracker() {
    const { meetingId } = useParams()
    const navigate = useNavigate()
    const [meeting, setMeeting] = useState(null)
    const [loading, setLoading] = useState(true)

    // Data State
    const [columns, setColumns] = useState([])
    const [rows, setRows] = useState([]) // Objects: { id: 1, data: { "Col": "Val", ... } }
    const [auditLogs, setAuditLogs] = useState([])

    // UI State
    const [filters, setFilters] = useState({}) // { "ColName": "filter_val" }
    const [showFilters, setShowFilters] = useState(false)
    const [activeMenuColId, setActiveMenuColId] = useState(null)

    // Feature State (Local for now, could be persisted)
    const [hiddenCols, setHiddenCols] = useState([]) // [colId, ...]
    const [frozenCols, setFrozenCols] = useState([]) // [colId, ...]
    const [lockedCols, setLockedCols] = useState([]) // [colId, ...]
    const [showHiddenManager, setShowHiddenManager] = useState(false)

    // Modal State
    const [isAddColModalOpen, setIsAddColModalOpen] = useState(false)
    const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false)
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
    const [isShareModalOpen, setIsShareModalOpen] = useState(false)

    // History Filter State
    const [historyFilterCol, setHistoryFilterCol] = useState("all")

    // Temp State for Modals
    const [newColName, setNewColName] = useState("")
    const [newColType, setNewColType] = useState("text")
    const [shareUsername, setShareUsername] = useState("")
    const [editingCol, setEditingCol] = useState(null) // for options
    const [newOption, setNewOption] = useState("")

    const token = localStorage.getItem('token')

    useEffect(() => {
        fetchMeetingDetails()
    }, [meetingId])

    const fetchMeetingDetails = async () => {
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (response.ok) {
                const data = await response.json()
                setMeeting(data)

                // Process Columns
                const sortedCols = data.columns.sort((a, b) => a.order_index - b.order_index)
                setColumns(sortedCols)

                // Process Rows: Map DB rows to { id, ...data } flattened
                // Backend returns: [{ id: 1, data: {"Name": "Ali"} }, ...]
                if (data.rows) {
                    const processedRows = data.rows.map(r => ({ ...r.data, id: r.id }))
                    setRows(processedRows)
                } else {
                    setRows([])
                }
            } else if (response.status === 401) {
                console.error("Unauthorized - likely token expired")
            }
        } catch (e) {
            console.error("Error fetching meeting", e)
        } finally {
            setLoading(false)
        }
    }

    const handleCellChange = (rowIndex, colName, value) => {
        const updatedRows = [...rows]
        updatedRows[rowIndex] = { ...updatedRows[rowIndex], [colName]: value }
        setRows(updatedRows)
    }

    const handleAddRow = () => {
        setRows([...rows, { id: null }]) // New row has null ID
    }

    const handleDeleteRow = async (rowIndex, rowId) => {
        if (!confirm("Are you sure you want to delete this row?")) return;

        if (rowId) {
            // Delete from Backend
            try {
                await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/rows/${rowId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            } catch (e) { console.error(e) }
        }

        const updatedRows = rows.filter((_, index) => index !== rowIndex)
        setRows(updatedRows)
    }

    const handleSave = async () => {
        // Smart Sync: Send Objects with IDs
        try {
            const payloadRows = rows.map(r => {
                const { id, ...data } = r
                return { id: id, data: data }
            })

            const res = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/smart-sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ rows: payloadRows })
            })
            if (res.ok) {
                alert("Saved successfully!")
                fetchMeetingDetails() // Refresh to get IDs for new rows
            } else {
                alert("Failed to save.")
            }
        } catch (e) {
            console.error("Save failed", e)
            alert("Error saving data")
        }
    }

    // --- Column Actions ---
    const handleDeleteColumn = async (colId) => {
        if (!confirm("Delete this column? This action cannot be undone.")) return
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/columns/${colId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                setColumns(columns.filter(c => c.id !== colId))
                setActiveMenuColId(null)
            }
        } catch (e) { console.error(e) }
    }

    const openOptionsModal = (col) => {
        setEditingCol(col)
        setIsOptionsModalOpen(true)
        setActiveMenuColId(null)
    }

    const handleUpdateOptions = async () => {
        if (!editingCol) return
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/columns/${editingCol.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: editingCol.name,
                    type: editingCol.type,
                    options: editingCol.options,
                    order_index: editingCol.order_index
                })
            })
            if (res.ok) {
                alert("Options updated")
                setIsOptionsModalOpen(false)
                fetchMeetingDetails()
            }
        } catch (e) { console.error(e) }
    }

    const addOption = () => {
        if (newOption && editingCol) {
            const updated = { ...editingCol, options: [...(editingCol.options || []), newOption] }
            setEditingCol(updated)
            setNewOption("")
        }
    }

    const removeOption = (idx) => {
        const updatedOpts = editingCol.options.filter((_, i) => i !== idx)
        setEditingCol({ ...editingCol, options: updatedOpts })
    }

    // --- Advanced Column Features ---
    const toggleHide = (colId) => {
        if (hiddenCols.includes(colId)) {
            setHiddenCols(hiddenCols.filter(id => id !== colId))
        } else {
            setHiddenCols([...hiddenCols, colId])
        }
        setActiveMenuColId(null)
    }

    const toggleFreeze = (colId) => {
        if (frozenCols.includes(colId)) {
            setFrozenCols(frozenCols.filter(id => id !== colId))
        } else {
            setFrozenCols([...frozenCols, colId])
        }
        setActiveMenuColId(null)
    }

    const toggleLock = (colId) => {
        if (lockedCols.includes(colId)) {
            setLockedCols(lockedCols.filter(id => id !== colId))
        } else {
            setLockedCols([...lockedCols, colId])
        }
        setActiveMenuColId(null)
    }

    // --- History ---
    const fetchHistory = async () => {
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/audit`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                const logs = await res.json()
                setAuditLogs(logs)
                setIsHistoryModalOpen(true)
            }
        } catch (e) { console.error(e) }
    }

    // --- Filters ---
    const filteredRows = rows.filter(row => {
        if (!showFilters) return true
        return Object.keys(filters).every(key => {
            const filterVal = (filters[key] || "").toLowerCase()
            const cellVal = String(row[key] || "").toLowerCase()
            return cellVal.includes(filterVal)
        })
    })

    const displayedColumns = columns.filter(c => !hiddenCols.includes(c.id))

    // ... (Existing Import/Export/Share Handlers reuse) ...
    const handleExport = async () => {
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/export`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (!response.ok) throw new Error("Export failed")
            const blob = await response.blob()
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `${meeting.name}_Tracker.xlsx`
            document.body.appendChild(a)
            a.click()
            a.remove()
        } catch (e) { console.error("Failed to export") }
    }

    const handleImportExcel = async (e) => {
        const file = e.target.files[0]
        if (!file) return
        const formData = new FormData()
        formData.append('file', file)
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/import`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            })
            if (res.ok) {
                alert("Import successful! Refreshing...")
                fetchMeetingDetails()
            } else { alert("Import failed") }
        } catch (e) { console.error("Import error", e) }
    }

    const handleAddColumn = async () => {
        if (!newColName) return
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/columns`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: newColName, type: newColType, order_index: 99 })
            })
            if (res.ok) {
                setIsAddColModalOpen(false)
                setNewColName("")
                fetchMeetingDetails()
            }
        } catch (e) { console.error("Add Col error", e) }
    }

    // ... Share Helper reused ...
    const handleShare = async () => {
        if (!shareUsername) return
        try {
            const res = await fetch(`http://${window.location.hostname}:8000/meetings/${meetingId}/share?username=${shareUsername}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                alert(`Shared successfully with ${shareUsername}`)
                setShareUsername("")
                setIsShareModalOpen(false)
            } else {
                const err = await res.json()
                alert(err.detail || "Failed to share")
            }
        } catch (e) {
            console.error(e)
            alert("Share failed")
        }
    }

    if (loading) return <div>Loading Tracker...</div>
    if (!meeting) return <div className="p-4 text-center">Meeting not found or you don't have access.</div>

    return (
        <div className="h-full flex flex-col bg-white rounded-lg shadow-sm border border-gray-200 text-sm">
            {/* Header */}
            <div className="p-3 border-b border-gray-200 flex items-center justify-between bg-gray-50 rounded-t-lg">
                <div className="flex items-center space-x-4">
                    <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">{meeting.name}</h2>
                        <p className="text-xs text-gray-500">Professional Tracker</p>
                    </div>
                </div>

                <div className="flex items-center space-x-2">
                    {/* Hidden Column Manager */}
                    <div className="relative">
                        <button
                            onClick={() => setShowHiddenManager(!showHiddenManager)}
                            className={`p-2 rounded-lg ${hiddenCols.length > 0 ? 'text-orange-600 bg-orange-50' : 'text-gray-500 hover:bg-gray-100'}`}
                            title="Manage Hidden Columns"
                        >
                            {hiddenCols.length > 0 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        {showHiddenManager && (
                            <div className="absolute right-0 top-10 bg-white shadow-xl border border-gray-200 rounded-lg p-3 w-48 z-20">
                                <h4 className="text-xs font-bold text-gray-500 mb-2">Column Visibility</h4>
                                {columns.map(col => (
                                    <div key={col.id} className="flex items-center justify-between py-1">
                                        <span className="text-xs truncate">{col.name}</span>
                                        <button onClick={() => toggleHide(col.id)} className="text-blue-600 text-xs">
                                            {hiddenCols.includes(col.id) ? "Show" : "Hide"}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <button onClick={() => setShowFilters(!showFilters)} className={`p-2 rounded-lg ${showFilters ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`} title="Toggle Filters">
                        <Filter className="w-4 h-4" />
                    </button>
                    <button onClick={() => { setHistoryFilterCol("all"); fetchHistory(); }} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg" title="View Full History">
                        <History className="w-4 h-4" />
                    </button>
                    <div className="h-6 w-px bg-gray-300 mx-1"></div>
                    <button onClick={() => setIsShareModalOpen(true)} className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg" title="Share">
                        <Share2 className="w-5 h-5" />
                    </button>
                    <button onClick={() => setIsAddColModalOpen(true)} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 font-medium border border-gray-300">
                        + Add Column
                    </button>
                    <label className="flex items-center px-3 py-1.5 bg-green-50 text-green-700 rounded-md hover:bg-green-100 font-medium border border-green-200 cursor-pointer">
                        <Upload className="w-4 h-4 mr-1" />
                        Import
                        <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleImportExcel} />
                    </label>
                    <button onClick={handleExport} className="p-2 text-green-600 hover:bg-green-100 rounded-lg" title="Export">
                        <Download className="w-5 h-5" />
                    </button>
                    <button onClick={handleSave} className="flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 shadow-sm">
                        <Save className="w-4 h-4 mr-1" />
                        Save
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto p-4 custom-scrollbar">
                <table className="min-w-full divide-y divide-gray-200 border border-gray-200 shadow-sm relative border-collapse">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12 text-center bg-gray-50 sticky left-0 z-20 border-r border-gray-200">#</th>
                            {displayedColumns.map(col => (
                                <th
                                    key={col.id}
                                    className={`px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px] group relative border-r border-gray-100 ${frozenCols.includes(col.id) ? 'sticky left-12 z-20 bg-gray-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]' : ''}`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center">
                                            {frozenCols.includes(col.id) && <Pin className="w-3 h-3 mr-1 text-blue-500" />}
                                            {lockedCols.includes(col.id) && <Lock className="w-3 h-3 mr-1 text-red-500" />}
                                            <span>{col.name}</span>
                                        </div>
                                        <button onClick={() => setActiveMenuColId(activeMenuColId === col.id ? null : col.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded">
                                            <MoreVertical className="w-3 h-3" />
                                        </button>
                                    </div>

                                    {/* Column Menu */}
                                    {activeMenuColId === col.id && (
                                        <div className="absolute right-0 top-8 bg-white shadow-lg border border-gray-200 rounded-md z-30 w-40 py-1">
                                            {/* Advanced Features */}
                                            <button onClick={() => toggleFreeze(col.id)} className="block w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center">
                                                {frozenCols.includes(col.id) ? <><PinOff className="w-3 h-3 mr-2" /> Unfreeze</> : <><Pin className="w-3 h-3 mr-2" /> Freeze</>}
                                            </button>
                                            <button onClick={() => toggleLock(col.id)} className="block w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center">
                                                {lockedCols.includes(col.id) ? <><Unlock className="w-3 h-3 mr-2" /> Unlock (Edit)</> : <><Lock className="w-3 h-3 mr-2" /> Lock (Read-Only)</>}
                                            </button>
                                            <button onClick={() => toggleHide(col.id)} className="block w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center">
                                                <EyeOff className="w-3 h-3 mr-2" /> Hide
                                            </button>
                                            <div className="border-t border-gray-100 my-1"></div>

                                            <button onClick={() => { setHistoryFilterCol(col.name); fetchHistory(); }} className="block w-full text-left px-4 py-2 text-xs text-blue-600 hover:bg-blue-50 flex items-center">
                                                <History className="w-3 h-3 mr-2" /> History
                                            </button>

                                            {(col.type === 'select' || col.type === 'dropdown') && (
                                                <button onClick={() => openOptionsModal(col)} className="block w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-100 flex items-center">
                                                    <Settings className="w-3 h-3 mr-2" /> Options
                                                </button>
                                            )}
                                            <div className="border-t border-gray-100 my-1"></div>
                                            <button onClick={() => handleDeleteColumn(col.id)} className="block w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center">
                                                <Trash2 className="w-3 h-3 mr-2" /> Delete
                                            </button>
                                        </div>
                                    )}

                                    {/* Filter Input */}
                                    {showFilters && (
                                        <input
                                            type="text"
                                            className="mt-1 w-full text-xs p-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                                            placeholder="Filter..."
                                            value={filters[col.name] || ""}
                                            onChange={(e) => setFilters({ ...filters, [col.name]: e.target.value })}
                                        />
                                    )}
                                </th>
                            ))}
                            <th className="w-10"></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredRows.map((row, rowIndex) => (
                            <tr key={row.id || `temp-${rowIndex}`} className="hover:bg-gray-50 group/row">
                                <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-400 text-center sticky left-0 bg-white group-hover/row:bg-gray-50 border-r border-gray-200">{rowIndex + 1}</td>
                                {displayedColumns.map(col => (
                                    <td
                                        key={`${rowIndex}-${col.id}`}
                                        className={`px-0 py-0 border-r border-gray-100 last:border-r-0 relative ${frozenCols.includes(col.id) ? 'sticky left-12 bg-white group-hover/row:bg-gray-50 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]' : ''}`}
                                    >
                                        {(col.type === 'select' || col.type === 'dropdown') ? (
                                            <select
                                                disabled={lockedCols.includes(col.id)}
                                                value={row[col.name] || ""}
                                                onChange={(e) => handleCellChange(rowIndex, col.name, e.target.value)}
                                                className={`w-full h-full p-2 text-sm border-0 focus:ring-0 bg-transparent ${lockedCols.includes(col.id) ? 'cursor-not-allowed text-gray-500' : ''}`}
                                                style={{ minHeight: '40px' }}
                                            >
                                                <option value="">Select...</option>
                                                {col.options?.map(opt => (
                                                    <option key={opt} value={opt}>{opt}</option>
                                                ))}
                                            </select>
                                        ) : col.type === 'date' ? (
                                            <input
                                                disabled={lockedCols.includes(col.id)}
                                                type="date"
                                                value={row[col.name] || ""}
                                                onChange={(e) => handleCellChange(rowIndex, col.name, e.target.value)}
                                                className={`w-full h-full p-2 text-sm border-0 focus:ring-0 bg-transparent ${lockedCols.includes(col.id) ? 'cursor-not-allowed text-gray-500' : ''}`}
                                            />
                                        ) : (
                                            <input
                                                disabled={lockedCols.includes(col.id)}
                                                type="text"
                                                value={row[col.name] || ""}
                                                onChange={(e) => handleCellChange(rowIndex, col.name, e.target.value)}
                                                className={`w-full h-full p-2 text-sm border-0 focus:ring-0 bg-transparent ${lockedCols.includes(col.id) ? 'cursor-not-allowed text-gray-500' : ''}`}
                                            />
                                        )}
                                    </td>
                                ))}
                                <td className="px-2 py-2 text-center whitespace-nowrap">
                                    <button onClick={() => handleDeleteRow(rowIndex, row.id)} className="text-gray-400 hover:text-red-600 transition-colors" title="Delete Row">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {/* Add Row Button at bottom of table body */}
                        <tr>
                            <td colSpan={columns.length + 2} className="px-3 py-2">
                                <button
                                    onClick={handleAddRow}
                                    className="w-full py-2 bg-gray-50 hover:bg-gray-100 text-gray-500 text-sm border border-dashed border-gray-300 rounded flex items-center justify-center font-medium"
                                >
                                    + Add New Row
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* --- Modals --- */}

            {/* Add Column Modal */}
            {isAddColModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 relative">
                        <button onClick={() => setIsAddColModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                        <h3 className="text-lg font-bold mb-4">Add New Column</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Column Name</label>
                                <input type="text" value={newColName} onChange={e => setNewColName(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md p-2" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Type</label>
                                <select value={newColType} onChange={e => setNewColType(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md p-2">
                                    <option value="text">Text</option>
                                    <option value="date">Date</option>
                                    <option value="select">Dropdown</option>
                                </select>
                            </div>
                            <button onClick={handleAddColumn} className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Add Column</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Options Modal */}
            {isOptionsModalOpen && editingCol && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 relative">
                        <button onClick={() => setIsOptionsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                        <h3 className="text-lg font-bold mb-4">Edit Options for '{editingCol.name}'</h3>
                        <div className="space-y-3 mb-4 max-h-[200px] overflow-auto">
                            {(editingCol.options || []).map((opt, idx) => (
                                <div key={idx} className="flex justify-between items-center bg-gray-50 p-2 rounded">
                                    <span>{opt}</span>
                                    <button onClick={() => removeOption(idx)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            ))}
                        </div>
                        <div className="flex space-x-2">
                            <input
                                type="text"
                                value={newOption}
                                onChange={e => setNewOption(e.target.value)}
                                className="flex-1 border border-gray-300 rounded-md p-2 text-sm"
                                placeholder="New option"
                            />
                            <button onClick={addOption} className="bg-green-600 text-white px-3 rounded-md hover:bg-green-700 text-sm">Add</button>
                        </div>
                        <button onClick={handleUpdateOptions} className="w-full mt-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Save Changes</button>
                    </div>
                </div>
            )}

            {/* History Modal */}
            {isHistoryModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full p-6 relative h-[80vh] flex flex-col">
                        <button onClick={() => setIsHistoryModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>

                        <div className="mb-4">
                            <h3 className="text-lg font-bold flex items-center mb-1"><History className="w-5 h-5 mr-2" /> Audit Log History</h3>
                            <div className="flex space-x-2 text-sm text-gray-500">
                                <span>Filter by:</span>
                                <button
                                    onClick={() => setHistoryFilterCol("all")}
                                    className={`px-2 py-0.5 rounded ${historyFilterCol === "all" ? "bg-blue-100 text-blue-700 font-medium" : "hover:bg-gray-100"}`}
                                >
                                    All Columns
                                </button>
                                {historyFilterCol !== "all" && (
                                    <button className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-medium capitalize">
                                        {historyFilterCol}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 overflow-auto custom-scrollbar border rounded-lg">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Values</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Column</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {auditLogs.filter(l => historyFilterCol === "all" || l.column_name === historyFilterCol).length > 0 ? (
                                        auditLogs.filter(l => historyFilterCol === "all" || l.column_name === historyFilterCol).map(log => (
                                            <tr key={log.id} className="hover:bg-gray-50">
                                                <td className="px-4 py-3 text-sm">
                                                    <div className="flex flex-col">
                                                        <span className="text-red-500 line-through text-xs mb-1">{log.old_value || "(empty)"}</span>
                                                        <span className="text-green-600 font-medium bg-green-50 px-1 py-0.5 rounded w-fit">{log.new_value}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600 font-medium">{log.column_name}</td>
                                                <td className="px-4 py-3 text-sm">
                                                    <div className="flex items-center">
                                                        <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-xs text-indigo-700 font-bold mr-2">
                                                            U{log.changed_by_id}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-gray-500">
                                                    {new Date(log.created_at || new Date()).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="px-4 py-8 text-center text-sm text-gray-500 italic">No history found for this selection.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Share Modal (Keep existing) */}
            {isShareModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 relative">
                        <button onClick={() => setIsShareModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                        <h3 className="text-lg font-bold mb-4">Share Meeting</h3>
                        <input type="text" value={shareUsername} onChange={e => setShareUsername(e.target.value)} className="w-full border rounded p-2 mb-4" placeholder="Enter username" />
                        <button onClick={handleShare} className="w-full bg-purple-600 text-white rounded p-2">Share</button>
                    </div>
                </div>
            )}
        </div>
    )
}
