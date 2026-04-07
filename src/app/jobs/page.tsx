'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'

export default function JobsListPage() {
    const [jobs, setJobs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        async function fetchJobs() {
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
        fetchJobs()
    }, [])

    if (loading) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Loading jobs...</div>

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingTop: '80px' }}>
            <Header />
            <section className="hero" style={{ padding: '60px 0', background: 'linear-gradient(135deg, #0066cc 0%, #003366 100%)', color: 'white', textAlign: 'center' }}>
                <div className="container">
                    <h1 style={{ color: 'white', fontSize: '2.5rem', marginBottom: '10px' }}>Available Positions</h1>
                    <p style={{ color: '#e0e0e0', fontSize: '1.1rem' }}>Join our team and help shape the future.</p>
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
                            <Link
                                href={`/jobs/${job.id}`}
                                className="btn"
                                style={{ display: 'block', textAlign: 'center', width: '100%', padding: '12px' }}
                            >
                                View Details & Apply
                            </Link>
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
