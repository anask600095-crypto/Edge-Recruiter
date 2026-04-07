'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const router = useRouter()
    const supabase = createClient()

    async function handleLogin(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError(null)

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        })

        if (error) {
            setError(error.message)
            setLoading(false)
        } else {
            router.refresh()
            // Force a hard navigation to ensure middleware sees the new session cookie
            window.location.href = '/dashboard'
        }
    }

    return (
        <div className="auth-container" id="authPage">
            <div className="auth-left">
                {/* Adjusted image path for public folder */}
                <img src="/logo.png2 - Copy.png" alt="Edge Recruiter Logo" className="auth-logo" />
                <h1>Welcome to Edge Recruiter</h1>
                <p>Your Hiring Assistant!</p>
            </div>
            <div className="auth-right">
                <div className="auth-form">
                    <h2>Log In</h2>
                    {error && <div className="p-3 mb-4 text-sm text-red-500 bg-red-100 rounded">{error}</div>}
                    <form onSubmit={handleLogin}>
                        <div className="form-group">
                            <label htmlFor="email">Email</label>
                            <input
                                type="email"
                                id="email"
                                placeholder="Enter your email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <input
                                type="password"
                                id="password"
                                placeholder="Enter your password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <button type="submit" className="btn" disabled={loading}>
                            {loading ? 'Logging in...' : 'Log In'}
                        </button>
                        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                            <p>
                                Don't have an account? <a href="/signup">Create an account</a>
                            </p>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
