'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'

export default function FindCandidatePage() {
    const [jobs, setJobs] = useState<any[]>([])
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
                .from('jobs')
                .select('*')
                .eq('status', 'active')
                .order('created_at', { ascending: false })

            if (data) {
                setJobs(data)
            }
            setLoading(false)
        }
        checkRoleAndFetch()
    }, [router, supabase])

    if (loading) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Loading jobs...</div>

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingTop: '80px' }}>
            <Header />
            <section className="hero" style={{ padding: '60px 0', background: 'linear-gradient(135deg, #0066cc 0%, #003366 100%)', color: 'white', textAlign: 'center' }}>
                <div className="container">
                    <h1 style={{ color: 'white', fontSize: '2.5rem', marginBottom: '10px' }}>Dashboard / Find Candidate</h1>
                    <p style={{ color: '#e0e0e0', fontSize: '1.1rem' }}>Manage jobs and review applications.</p>
                </div>
            </section>

            <div className="container" style={{ padding: '60px 20px' }}>
                <div className="features-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '30px' }}>
                    {jobs.map((job) => (
                        <div key={job.id} className="feature-card" style={{ background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column' }}>
                            <h3 style={{ color: '#003366', fontSize: '1.5rem', marginBottom: '10px' }}>{job.title}</h3>
                            <p style={{ color: '#666', fontSize: '0.95rem', marginBottom: '20px', flex: 1 }}>{job.description}</p>
                            <div style={{ marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {job.requirements?.map((req: string, i: number) => (
                                    <span key={i} style={{ background: '#eff6ff', color: '#2563eb', padding: '4px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 500 }}>
                                        {req}
                                    </span>
                                ))}
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <Link
                                    href={`/jobs/${job.id}`}
                                    className="btn btn-secondary"
                                    style={{ flex: 1, textAlign: 'center', padding: '10px' }}
                                >
                                    Details
                                </Link>
                                <Link
                                    href={`/find-candidate/${job.id}/search`}
                                    className="btn"
                                    style={{ flex: 1, textAlign: 'center', padding: '10px' }}
                                >
                                    Search Candidates
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
                {jobs.length === 0 && (
                    <p style={{ textAlign: 'center', color: '#666', fontSize: '1.2rem', marginTop: '40px' }}>No active job openings at the moment.</p>
                )}
            </div>
        </div>
    )
}
