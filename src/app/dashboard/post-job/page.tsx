'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import Link from 'next/link'

export default function PostJobPage() {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [requirements, setRequirements] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()
    const supabase = createClient()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            router.push('/login')
            return
        }

        const requirementsArray = requirements.split(',').map(r => r.trim())

        const { error } = await supabase
            .from('jobs')
            .insert({
                title,
                description,
                requirements: requirementsArray,
                recruiter_id: user.id
            })

        if (error) {
            alert('Error creating job: ' + error.message)
        } else {
            alert('Job posted successfully!')
            router.push('/dashboard')
        }
        setLoading(false)
    }

    return (
        <div className="container" style={{ padding: '40px 20px' }}>
            <div className="section-title">
                <h2>Post a New Job</h2>
                <p>Create a new position to find the perfect candidate.</p>
            </div>

            <div style={{ maxWidth: '600px', margin: '0 auto', background: 'white', padding: '30px', borderRadius: '10px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' }}>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Job Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            style={{ width: '100%', padding: '12px 15px', border: '1px solid #ddd', borderRadius: '5px', minHeight: '150px', fontFamily: 'inherit' }}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Requirements (comma separated)</label>
                        <input
                            type="text"
                            value={requirements}
                            onChange={(e) => setRequirements(e.target.value)}
                            placeholder="React, Node.js, Team player"
                        />
                    </div>
                    <div style={{ textAlign: 'center', marginTop: '30px' }}>
                        <button
                            type="submit"
                            className="btn"
                            disabled={loading}
                        >
                            {loading ? 'Posting...' : 'Post Job'}
                        </button>
                        <Link href="/dashboard" className="btn btn-secondary" style={{ marginLeft: '10px' }}>
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    )
}
