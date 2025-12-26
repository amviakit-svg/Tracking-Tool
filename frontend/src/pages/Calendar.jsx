import { useState, useEffect } from 'react'
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'

export default function Calendar() {
    const [currentDate, setCurrentDate] = useState(new Date())
    const [events, setEvents] = useState([])
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [selectedDate, setSelectedDate] = useState(null)
    const [newEvent, setNewEvent] = useState({ title: '', description: '', start_time: '', end_time: '' })
    const token = localStorage.getItem('token')

    useEffect(() => {
        fetchEvents()
    }, [currentDate])

    const fetchEvents = async () => {
        const start = startOfMonth(currentDate).toISOString()
        const end = endOfMonth(currentDate).toISOString()

        try {
            const response = await fetch(`http://localhost:8000/calendar/events?start=${start}&end=${end}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (response.ok) {
                const data = await response.json()
                setEvents(data)
            }
        } catch (e) { console.error(e) }
    }

    const handleCreateEvent = async (e) => {
        e.preventDefault()
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/calendar/events`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...newEvent,
                    start_time: new Date(newEvent.start_time).toISOString(),
                    end_time: new Date(newEvent.end_time).toISOString()
                })
            })
            if (response.ok) {
                fetchEvents()
                setIsModalOpen(false)
                setNewEvent({ title: '', description: '', start_time: '', end_time: '' })
            }
        } catch (e) { }
    }

    const onDateClick = (day) => {
        setSelectedDate(day)
        // Pre-fill modal with clicked date
        const dateStr = format(day, "yyyy-MM-dd'T'09:00")
        const endDateStr = format(day, "yyyy-MM-dd'T'10:00")
        setNewEvent({ ...newEvent, start_time: dateStr, end_time: endDateStr })
        setIsModalOpen(true)
    }

    // Grid Generation
    const monthStart = startOfMonth(currentDate)
    const monthEnd = endOfMonth(monthStart)
    const startDate = startOfWeek(monthStart)
    const endDate = endOfWeek(monthEnd)
    const dateFormat = "d"
    const days = eachDayOfInterval({ start: startDate, end: endDate })

    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

    return (
        <div className="h-full flex flex-col bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-gray-200">
                <div className="flex items-center space-x-4">
                    <h2 className="text-xl font-bold text-gray-900">
                        {format(currentDate, "MMMM yyyy")}
                    </h2>
                    <div className="flex space-x-1">
                        <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-1 hover:bg-gray-100 rounded">
                            <ChevronLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-1 hover:bg-gray-100 rounded">
                            <ChevronRight className="w-5 h-5 text-gray-600" />
                        </button>
                    </div>
                </div>

                <button
                    onClick={() => { setSelectedDate(new Date()); setIsModalOpen(true); }}
                    className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Event
                </button>
            </div>

            {/* Calendar Grid */}
            <div className="flex-1 overflow-auto p-4">
                <div className="grid grid-cols-7 gap-2 mb-2">
                    {daysOfWeek.map(day => (
                        <div key={day} className="text-center text-sm font-medium text-gray-500 uppercase tracking-wider">
                            {day}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-2 auto-rows-[120px]">
                    {days.map((day, dayIdx) => {
                        const dayEvents = events.filter(e => isSameDay(new Date(e.start_time), day))
                        return (
                            <div
                                key={day.toString()}
                                onClick={() => onDateClick(day)}
                                className={`
                                    border rounded-lg p-2 transition-colors cursor-pointer hover:border-blue-300
                                    ${!isSameMonth(day, monthStart) ? "bg-gray-50 text-gray-400" : "bg-white"}
                                    ${isSameDay(day, new Date()) ? "border-blue-500 ring-1 ring-blue-500 bg-blue-50" : "border-gray-200"}
                                `}
                            >
                                <div className="text-right text-xs font-semibold mb-1">
                                    {format(day, dateFormat)}
                                </div>
                                <div className="space-y-1 overflow-y-auto max-h-[85px]">
                                    {dayEvents.map(event => (
                                        <div key={event.id} className="text-xs p-1 rounded bg-blue-100 text-blue-700 truncate" title={event.title}>
                                            {event.title}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Event Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 relative">
                        <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                            <X className="w-5 h-5" />
                        </button>
                        <h3 className="text-lg font-bold mb-4">Add Event</h3>
                        <form onSubmit={handleCreateEvent} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Title</label>
                                <input
                                    type="text" required
                                    className="mt-1 w-full border border-gray-300 rounded-md p-2 text-sm"
                                    value={newEvent.title}
                                    onChange={e => setNewEvent({ ...newEvent, title: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Start</label>
                                    <input
                                        type="datetime-local" required
                                        className="mt-1 w-full border border-gray-300 rounded-md p-2 text-sm"
                                        value={newEvent.start_time}
                                        onChange={e => setNewEvent({ ...newEvent, start_time: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">End</label>
                                    <input
                                        type="datetime-local" required
                                        className="mt-1 w-full border border-gray-300 rounded-md p-2 text-sm"
                                        value={newEvent.end_time}
                                        onChange={e => setNewEvent({ ...newEvent, end_time: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Description</label>
                                <textarea
                                    className="mt-1 w-full border border-gray-300 rounded-md p-2 text-sm"
                                    rows="3"
                                    value={newEvent.description}
                                    onChange={e => setNewEvent({ ...newEvent, description: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end pt-2">
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm">
                                    Save Event
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
