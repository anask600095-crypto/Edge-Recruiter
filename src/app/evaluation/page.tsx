'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'

export default function EvaluationPage() {
    const [applications, setApplications] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const router = useRouter()
    const supabase = createClient()

    useEffect(() => {
        async function checkRoleAndFetch() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                router.push('/login')
                return
            }

            const { data: profile } = await supabase
                .from('users')
                .select('role')
                .eq('id', user.id)
                .single()

            if (!profile || (profile.role !== 'hr' && profile.role !== 'admin')) {
                router.push('/dashboard')
                return
            }

            const { data, error } = await supabase
                .from('applications')
                .select(`
                    *,
                    jobs (title)
                `)
                .order('ai_score', { ascending: false })

            if (data) setApplications(data)
            setLoading(false)
        }
        checkRoleAndFetch()
    }, [router, supabase])

    if (loading) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Loading evaluations...</div>

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh' }}>
            <Header />
            <div className="container" style={{ padding: '40px 20px' }}>
                <div className="section-title">
                    <h2>Candidate Evaluation</h2>
                    <p>Review AI-ranked candidates and take action.</p>
                </div>

                <div style={{ backgroundColor: 'white', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: '#f8f9fa' }}>
                            <tr>
                                <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Score</th>
                                <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Job Title</th>
                                <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Status</th>
                                <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {applications.map((app) => (
                                <tr key={app.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{
                                            fontWeight: 'bold',
                                            fontSize: '1.2rem',
                                            color: app.ai_score > 70 ? '#28a745' : '#e67e22'
                                        }}>
                                            {app.ai_score}%
                                        </span>
                                    </td>
                                    <td style={{ padding: '15px' }}>{app.jobs?.title}</td>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{
                                            background: '#e0f0ff',
                                            color: '#0066cc',
                                            padding: '5px 10px',
                                            borderRadius: '15px',
                                            fontSize: '0.85rem'
                                        }}>
                                            {app.status}
                                        </span>
                                    </td>
                                    <td style={{ padding: '15px' }}>
                                        <button className="btn" style={{ padding: '5px 15px', fontSize: '0.9rem', marginRight: '10px' }}>View Resume</button>
                                        <button className="btn btn-secondary" style={{ padding: '5px 15px', fontSize: '0.9rem' }}>Details</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
