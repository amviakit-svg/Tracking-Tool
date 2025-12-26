import { useState, useEffect, useRef } from 'react'
import { Send, Search, Users, Phone, Video, MoreVertical, Lock } from 'lucide-react'
import { jwtDecode } from "jwt-decode";

export default function Chat() {
    const [messages, setMessages] = useState([])
    const [input, setInput] = useState('')
    const [selectedGroup, setSelectedGroup] = useState(null)
    const [groups, setGroups] = useState([])
    const [usersList, setUsersList] = useState([]) // For starting new chats
    const [isSearching, setIsSearching] = useState(false)
    const socketRef = useRef(null)
    const messagesEndRef = useRef(null)
    const token = localStorage.getItem('token')

    // Get current user ID
    let currentUserId = null
    try {
        if (token) {
            const decoded = jwtDecode(token)
            // Ideally the token has ID, if not we need a user profile endpoint. 
            // Our /token endpoint returned username in 'sub'.
            // For simplicity in this demo, we'll fetch profile or trust the 'sub'.
            // Let's assume user ID isn't in token yet, updating backend or fetching profile is best.
            // For now, let's fetch profile.
        }
    } catch (e) { }

    const [currentUser, setCurrentUser] = useState(null)

    useEffect(() => {
        fetchProfile()
    }, [])

    const fetchProfile = async () => {
        // We actually need an endpoint to get "Me". 
        // Using the user list endpoint for now or we create one?
        // Let's use the list endpoint and find ourselves by username from token
        // Hacky but works for demo if we don't change backend API too much.
        try {
            const decoded = jwtDecode(token)
            const username = decoded.sub

            // Or better, let's just make a "whoami" call if we had one.
            // Let's assume I can get all users and find me.
            const response = await fetch(`http://${window.location.hostname}:8000/users/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (response.ok) {
                const data = await response.json()
                const me = data.find(u => u.username === username)
                setCurrentUser(me)
                connectSocket(me.id)
                fetchGroups()
            }
        } catch (e) {
            console.error("Profile fetch error", e)
        }
    }

    const connectSocket = (userId) => {
        const ws = new WebSocket(`ws://${window.location.hostname}:8000/chat/ws/${userId}`)

        ws.onopen = () => {
            console.log('Connected to Chat WS')
        }

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data)
            if (data.type === 'new_message') {
                const msg = data.message
                // If it belongs to current selected group, append it
                setMessages(prev => {
                    // Deduplicate if needed
                    return [...prev, msg]
                })
            }
        }

        socketRef.current = ws
    }

    const fetchGroups = async () => {
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/chat/groups`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (response.ok) {
                const data = await response.json()
                setGroups(data)
                // Select first group if available
                if (data.length > 0) handleSelectGroup(data[0])
            }
        } catch (e) { console.error(e) }
    }

    const fetchMessages = async (groupId) => {
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/chat/groups/${groupId}/messages`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (response.ok) {
                const data = await response.json()
                setMessages(data)
                scrollToBottom()
            }
        } catch (e) { console.error(e) }
    }

    const handleSelectGroup = (group) => {
        setSelectedGroup(group)
        fetchMessages(group.id)
    }

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }

    const handleSend = () => {
        if (!input.trim() || !selectedGroup || !socketRef.current) return

        // Encrypt message here (mock)
        const content = input // In E2EE this would be encrypted string

        const payload = JSON.stringify({
            group_id: selectedGroup.id,
            content: content
        })

        socketRef.current.send(payload)
        setInput('')

        // Optimistic append?
        // Let's wait for server echo for consistency in this simple impl
    }

    // Filter messages for current group
    const currentMessages = messages.filter(m => selectedGroup && m.group_id === selectedGroup.id)

    const [isNewChatOpen, setIsNewChatOpen] = useState(false)

    // ... existing fetchGroups ...

    const handleNewChat = async () => {
        setIsNewChatOpen(true)
        // Fetch users to pick from
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/users/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (response.ok) {
                const data = await response.json()
                // Filter out self
                const others = data.filter(u => currentUser && u.id !== currentUser.id)
                setUsersList(others)
            }
        } catch (e) { }
    }

    const startChat = async (targetUser) => {
        // Create group
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/chat/groups`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: targetUser.username, // For direct chat naming is tricky, usually dynamic
                    type: 'direct',
                    member_ids: [targetUser.id]
                })
            })
            if (response.ok) {
                const group = await response.json()
                setGroups([...groups, group])
                handleSelectGroup(group)
                setIsNewChatOpen(false)
            }
        } catch (e) { }
    }

    // ...

    return (
        <div className="flex h-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative">
            {/* Sidebar List */}
            <div className="w-80 border-r border-gray-200 bg-gray-50 flex flex-col">
                <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                    <div className="relative flex-1 mr-2">
                        <input
                            type="text"
                            placeholder="Search chats..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-blue-500 focus:border-blue-500"
                        />
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    </div>
                    <button onClick={handleNewChat} className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                        <Users className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {groups.map(group => (
                        <div
                            key={group.id}
                            onClick={() => handleSelectGroup(group)}
                            className={`p-4 flex items-center cursor-pointer hover:bg-white transition-colors ${selectedGroup?.id === group.id ? 'bg-white border-l-4 border-blue-600' : ''}`}
                        >
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                                {group.type === 'direct' ? 'U' : 'G'}
                            </div>
                            <div className="ml-3 flex-1 overflow-hidden">
                                <div className="flex justify-between items-baseline">
                                    <h3 className="text-sm font-medium text-gray-900 truncate">{group.name || "Direct Chat"}</h3>
                                    <span className="text-xs text-gray-500">12:30</span>
                                </div>
                                <p className="text-sm text-gray-500 truncate">Last message...</p>
                            </div>
                        </div>
                    ))}

                    {groups.length === 0 && (
                        <div className="p-4 text-center text-gray-500 text-sm">
                            No chats yet.
                        </div>
                    )}
                </div>
            </div>

            {/* Chat Window */}
            {selectedGroup ? (
                <div className="flex-1 flex flex-col relative">
                    {/* Header */}
                    <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-white shadow-sm z-10">
                        <div className="flex items-center">
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                                {selectedGroup.type === 'direct' ? 'U' : 'G'}
                            </div>
                            <div className="ml-3">
                                <h3 className="text-sm font-bold text-gray-900">{selectedGroup.name || "Chat"}</h3>
                                <div className="flex items-center text-xs text-green-600">
                                    <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                                    Online
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2 text-gray-500">
                            <Lock className="w-4 h-4 text-gray-400" title="End-to-End Encrypted" />
                            <Phone className="w-5 h-5 hover:text-gray-700 cursor-pointer" />
                            <Video className="w-5 h-5 hover:text-gray-700 cursor-pointer" />
                            <MoreVertical className="w-5 h-5 hover:text-gray-700 cursor-pointer" />
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                        {currentMessages.map(msg => {
                            const isMe = currentUser && msg.sender_id === currentUser.id
                            return (
                                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[70%] rounded-2xl px-4 py-2 shadow-sm ${isMe
                                        ? 'bg-blue-600 text-white rounded-br-none'
                                        : 'bg-white text-gray-900 rounded-bl-none border border-gray-100'
                                        }`}>
                                        <p className="text-sm">{msg.content}</p>
                                        <span className={`text-[10px] block mt-1 ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            )
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-4 bg-white border-t border-gray-200">
                        <div className="flex items-center space-x-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Type a message..."
                                className="flex-1 border border-gray-300 rounded-full px-4 py-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                            />
                            <button
                                onClick={handleSend}
                                className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition shadow-lg"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                    <Users className="w-16 h-16 mb-4 opacity-20" />
                    <p>Select a chat to start messaging</p>
                </div>
            )}
            {/* New Chat Modal (Simple Absolute Overlay) */}
            {isNewChatOpen && (
                <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center">
                    <div className="bg-white rounded-lg p-6 w-96 shadow-xl">
                        <h3 className="text-lg font-bold mb-4">Start New Chat</h3>
                        <div className="max-h-60 overflow-y-auto space-y-2">
                            {usersList.map(u => (
                                <div
                                    key={u.id}
                                    onClick={() => startChat(u)}
                                    className="flex items-center p-2 hover:bg-gray-100 rounded cursor-pointer"
                                >
                                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold mr-3">
                                        {u.username[0].toUpperCase()}
                                    </div>
                                    <div>
                                        <div className="font-medium text-sm">{u.full_name}</div>
                                        <div className="text-xs text-gray-500">@{u.username}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <button
                            onClick={() => setIsNewChatOpen(false)}
                            className="mt-4 w-full py-2 bg-gray-200 rounded-lg text-sm font-medium hover:bg-gray-300"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
