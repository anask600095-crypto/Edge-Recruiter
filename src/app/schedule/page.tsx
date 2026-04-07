'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'

export default function SchedulePage() {
    const [applications, setApplications] = useState<any[]>([])
    const [selectedApp, setSelectedApp] = useState('')
    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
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
                    id, 
                    ai_score,
                    status,
                    interview_date,
                    resume_url,
                    rating,
                    jobs (title),
                    users:candidate_id (first_name, last_name, email)
                `)
                .or('status.eq.applied,status.eq.interview_scheduled')

            if (data) setApplications(data)
            setLoading(false)
        }
        checkRoleAndFetch()
    }, [router, supabase])

    const handleRate = async (appId: string, star: number) => {
        const { error } = await supabase
            .from('applications')
            .update({ rating: star })
            .eq('id', appId)

        if (error) {
            alert('Error updating rating: ' + error.message)
        } else {
            setApplications(prev => prev.map(app =>
                app.id === appId ? { ...app, rating: star } : app
            ))
        }
    }

    const handleSchedule = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedApp) return alert('Please select a candidate')

        const scheduledDateTime = new Date(`${date}T${time}`).toISOString()
        const { error } = await supabase
            .from('applications')
            .update({
                status: 'interview_scheduled',
                interview_date: scheduledDateTime
            })
            .eq('id', selectedApp)

        if (error) {
            alert('Error scheduling: ' + error.message)
        } else {
            alert('Interview Scheduled Successfully!')
            // Status update local state
            setApplications(prev => prev.map(app =>
                app.id === selectedApp ? { ...app, status: 'interview_scheduled', interview_date: scheduledDateTime } : app
            ))
            setSelectedApp('')
        }
    }

    if (loading) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Loading...</div>

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingBottom: '100px' }}>
            <Header />
            <div className="container" style={{ padding: '40px 20px' }}>
                <div className="section-title">
                    <h2>Interview Manager</h2>
                    <p>Screen candidates, rate their CVs, and schedule interviews.</p>
                </div>

                {/* Candidate List with Ratings */}
                <div style={{ background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)', marginBottom: '40px' }}>
                    <h3 style={{ marginBottom: '20px' }}>Candidate Queue</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                                    <th style={{ padding: '12px' }}>Candidate Details</th>
                                    <th style={{ padding: '12px' }}>AI Match</th>
                                    <th style={{ padding: '12px' }}>CV Rating</th>
                                    <th style={{ padding: '12px' }}>Status</th>
                                    <th style={{ padding: '12px' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {applications.map(app => (
                                    <tr key={app.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                        <td style={{ padding: '15px 12px' }}>
                                            <div style={{ fontWeight: 'bold' }}>{(app.users as any)?.first_name} {(app.users as any)?.last_name}</div>
                                            <div style={{ fontSize: '0.8rem', color: '#666' }}>{(app.users as any)?.email}</div>
                                            <div style={{ marginTop: '5px' }}>
                                                <a href={app.resume_url} target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 'bold' }}>View CV ↗</a>
                                            </div>
                                        </td>
                                        <td style={{ padding: '15px 12px' }}>
                                            <span style={{ padding: '4px 10px', background: '#eff6ff', color: '#2563eb', borderRadius: '15px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                                                {app.ai_score}%
                                            </span>
                                        </td>
                                        <td style={{ padding: '15px 12px' }}>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                                {[1, 2, 3, 4, 5].map(star => (
                                                    <span
                                                        key={star}
                                                        onClick={() => handleRate(app.id, star)}
                                                        style={{ cursor: 'pointer', fontSize: '1.2rem', color: star <= (app.rating || 0) ? '#f59e0b' : '#ddd' }}
                                                    >★</span>
                                                ))}
                                            </div>
                                        </td>
                                        <td style={{ padding: '15px 12px' }}>
                                            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', background: app.status === 'interview_scheduled' ? '#dcfce7' : '#fff7ed', color: app.status === 'interview_scheduled' ? '#166534' : '#9a3412', padding: '4px 10px', borderRadius: '10px', textTransform: 'uppercase' }}>
                                                {app.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td style={{ padding: '15px 12px' }}>
                                            <button
                                                onClick={() => {
                                                    setSelectedApp(app.id);
                                                    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
                                                }}
                                                className="btn"
                                                style={{ padding: '8px 15px', fontSize: '0.85rem' }}
                                            >
                                                {app.status === 'interview_scheduled' ? 'Reschedule' : 'Schedule'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {applications.length === 0 && <p style={{ textAlign: 'center', padding: '20px', color: '#888' }}>No candidates found.</p>}
                    </div>
                </div>

                {/* Scheduling Form */}
                {selectedApp && (
                    <div id="schedule-form" style={{ background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)', maxWidth: '600px', margin: '0 auto' }}>
                        <h3 style={{ marginBottom: '20px' }}>Set Interview Time</h3>
                        <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '20px' }}>
                            Candidate: <strong>{applications.find(a => a.id === selectedApp)?.users?.first_name}</strong>
                        </p>
                        <form onSubmit={handleSchedule}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                                <div className="form-group">
                                    <label>Date</label>
                                    <input
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '5px' }}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Time</label>
                                    <input
                                        type="time"
                                        value={time}
                                        onChange={(e) => setTime(e.target.value)}
                                        style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '5px' }}
                                        required
                                    />
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', marginTop: '30px' }}>
                                <button type="submit" className="btn" style={{ flex: 1, background: '#10b981' }}>Confirm Schedule</button>
                                <button type="button" onClick={() => setSelectedApp('')} className="btn" style={{ background: '#6b7280' }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    )
}
