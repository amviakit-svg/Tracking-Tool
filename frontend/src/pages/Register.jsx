import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function Register() {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirm_password: '',
        full_name: '',
        designation: '',
        company_name: '',
        phone_number: ''
    })
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleRegister = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        if (formData.password !== formData.confirm_password) {
            setError("Passwords do not match")
            return
        }

        try {
            const response = await fetch(`http://${window.location.hostname}:8000/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                const data = await response.json()
                throw new Error(data.detail || 'Registration failed')
            }

            setSuccess('Registration successful! Please contact an Admin to approve your account.')
            setFormData({
                username: '', email: '', password: '', confirm_password: '',
                full_name: '', designation: '', company_name: '', phone_number: ''
            })
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-xl shadow-lg border border-gray-100">
                <div className="text-center">
                    <h2 className="text-3xl font-bold text-gray-900">
                        Create New Account
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">
                        Join the Tracking Tool
                    </p>
                </div>

                {success && (
                    <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded relative">
                        {success}
                    </div>
                )}

                <form className="mt-8 space-y-4" onSubmit={handleRegister}>
                    <div className="grid grid-cols-1 gap-4">
                        <input name="full_name" type="text" required placeholder="Full Name" value={formData.full_name} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                        <input name="username" type="text" required placeholder="Username (Unique)" value={formData.username} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                        <input name="email" type="email" required placeholder="Email Address" value={formData.email} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />

                        <div className="grid grid-cols-2 gap-4">
                            <input name="designation" type="text" placeholder="Designation" value={formData.designation} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                            <input name="company_name" type="text" placeholder="Company Name" value={formData.company_name} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                        </div>

                        <input name="phone_number" type="tel" placeholder="Phone Number" value={formData.phone_number} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />

                        <input name="password" type="password" required placeholder="Password" value={formData.password} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                        <input name="confirm_password" type="password" required placeholder="Confirm Password" value={formData.confirm_password} onChange={handleChange} className="appearance-none rounded relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                    </div>

                    {error && (
                        <div className="text-red-500 text-sm text-center">
                            {error}
                        </div>
                    )}

                    <div>
                        <button
                            type="submit"
                            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
                        >
                            Request Account
                        </button>
                    </div>

                    <div className="text-center mt-4">
                        <Link to="/login" className="text-sm text-primary-600 hover:text-primary-500">
                            Already have an account? Sign in
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    )
}
