'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Header from '@/components/Header'

export default function AdminControlPage() {
    const [loading, setLoading] = useState(true)
    const [userRole, setUserRole] = useState<string | null>(null)
    const [data, setData] = useState({
        jobs: [] as any[],
        resumes: [] as any[],
        candidates: [] as any[]
    })
    const router = useRouter()
    const supabase = createClient()

    useEffect(() => {
        async function checkAdmin() {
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

            if (!profile || profile.role !== 'admin') {
                router.push('/dashboard')
                return
            }

            setUserRole(profile.role)
            fetchAllData()
        }
        checkAdmin()
    }, [router, supabase])

    async function fetchAllData() {
        setLoading(true)
        try {
            // Fetch everything separately to avoid join issues
            const [jobsRes, resumesRes, usersRes] = await Promise.all([
                supabase.from('jobs').select('*').order('created_at', { ascending: false }),
                supabase.from('resumes').select('*').order('created_at', { ascending: false }),
                supabase.from('users').select('*').order('created_at', { ascending: false })
            ])

            if (jobsRes.error) console.error('Jobs fetch error:', jobsRes.error);
            if (resumesRes.error) console.error('Resumes fetch error:', resumesRes.error);
            if (usersRes.error) console.error('Users fetch error:', usersRes.error);

            const allUsers = usersRes.data || [];

            // Manually link resumes to user data
            const combinedResumes = (resumesRes.data || []).map(res => ({
                ...res,
                users: allUsers.find(u => u.id === res.user_id)
            }))

            setData({
                jobs: jobsRes.data || [],
                resumes: combinedResumes,
                candidates: allUsers.filter(u => u.role === 'candidate')
            })
        } catch (error) {
            console.error('Error fetching admin data:', error)
        } finally {
            setLoading(false)
        }
    }

    const deleteItem = async (table: string, id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete ${name}?`)) return

        setLoading(true)
        try {
            if (table === 'jobs') {
                // Delete applications for this job first
                await supabase.from('applications').delete().eq('job_id', id)
            } else if (table === 'users') {
                // Delete applications and resumes for this candidate first
                await supabase.from('applications').delete().eq('candidate_id', id)
                await supabase.from('resumes').delete().eq('user_id', id)
            }

            const { error } = await supabase.from(table).delete().eq('id', id)
            if (error) throw error

            alert('Deleted successfully.')
            fetchAllData()
        } catch (err: any) {
            alert('Error: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    const masterReset = async () => {
        if (!confirm('🚨 MASTER RESET 🚨\n\nThis will delete ALL Jobs, ALL CVs, and ALL Candidate accounts PERMANENTLY.\n\nAre you ABSOLUTELY sure?')) return
        if (!confirm('LAST WARNING: This is irreversible. Type "DELETE" (or just click OK again) to proceed.')) return

        setLoading(true)
        try {
            await Promise.all([
                supabase.from('applications').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
                supabase.from('jobs').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
                supabase.from('resumes').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
                supabase.from('users').delete().eq('role', 'candidate')
            ])
            alert('System has been completely reset.')
            fetchAllData()
        } catch (err: any) {
            alert('Error during reset: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    if (loading && data.jobs.length === 0) return <div style={{ padding: '100px', textAlign: 'center' }}>Loading Admin Panel...</div>

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingTop: '80px' }}>
            <Header />
            <div className="container" style={{ padding: '40px 20px' }}>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <h1 style={{ color: '#dc2626', marginBottom: '5px' }}>System Control Panel (Admin)</h1>
                        <p style={{ color: '#666' }}>Manage every single Job, CV, and Email account individually or all at once.</p>
                    </div>
                    <button
                        onClick={masterReset}
                        className="btn"
                        style={{ background: '#000', color: '#ff4d4d', border: '2px solid #ff4d4d', fontWeight: 'bold' }}
                    >
                        🚨 MASTER SYSTEM RESET
                    </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '40px' }}>

                    {/* Jobs Management */}
                    <div style={{ background: 'white', padding: '25px', borderRadius: '15px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                📋 All Jobs ({data.jobs.length})
                            </h2>
                            <button
                                onClick={async () => {
                                    if (confirm('Delete all jobs?')) {
                                        await supabase.from('jobs').delete().neq('id', '00000000-0000-0000-0000-000000000000')
                                        fetchAllData()
                                    }
                                }}
                                style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '5px 15px', borderRadius: '5px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}
                            >
                                DELETE ALL JOBS
                            </button>
                        </div>
                        <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '10px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#f8f9fa', position: 'sticky', top: 0 }}>
                                    <tr>
                                        <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.8rem' }}>Job Title</th>
                                        <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.8rem' }}>Location</th>
                                        <th style={{ padding: '12px', textAlign: 'center', fontSize: '0.8rem' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.jobs.map(job => (
                                        <tr key={job.id} style={{ borderTop: '1px solid #eee' }}>
                                            <td style={{ padding: '12px', fontSize: '0.9rem' }}>{job.title}</td>
                                            <td style={{ padding: '12px', fontSize: '0.8rem', color: '#666' }}>{job.location}</td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                <button onClick={() => deleteItem('jobs', job.id, job.title)} style={{ color: '#dc2626', background: 'none', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Resumes Management */}
                    <div style={{ background: 'white', padding: '25px', borderRadius: '15px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                📄 All CVs / Resumes ({data.resumes.length})
                            </h2>
                            <button
                                onClick={async () => {
                                    if (confirm('Delete all resumes?')) {
                                        await supabase.from('resumes').delete().neq('id', '00000000-0000-0000-0000-000000000000')
                                        fetchAllData()
                                    }
                                }}
                                style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '5px 15px', borderRadius: '5px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}
                            >
                                DELETE ALL CVs
                            </button>
                        </div>
                        <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '10px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#f8f9fa', position: 'sticky', top: 0 }}>
                                    <tr>
                                        <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.8rem' }}>File Name</th>
                                        <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.8rem' }}>Candidate</th>
                                        <th style={{ padding: '12px', textAlign: 'center', fontSize: '0.8rem' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.resumes.map(res => (
                                        <tr key={res.id} style={{ borderTop: '1px solid #eee' }}>
                                            <td style={{ padding: '12px', fontSize: '0.9rem' }}>{res.file_name}</td>
                                            <td style={{ padding: '12px', fontSize: '0.8rem', color: '#666' }}>{res.users?.first_name} ({res.users?.email})</td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                <button onClick={() => deleteItem('resumes', res.id, res.file_name)} style={{ color: '#dc2626', background: 'none', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Candidate Accounts Management */}
                    <div style={{ background: 'white', padding: '25px', borderRadius: '15px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                📧 Candidate Accounts ({data.candidates.length})
                            </h2>
                            <button
                                onClick={async () => {
                                    if (confirm('Delete all candidates?')) {
                                        await supabase.from('users').delete().eq('role', 'candidate')
                                        fetchAllData()
                                    }
                                }}
                                style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '5px 15px', borderRadius: '5px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}
                            >
                                DELETE ALL CANDIDATES
                            </button>
                        </div>
                        <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '10px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#f8f9fa', position: 'sticky', top: 0 }}>
                                    <tr>
                                        <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.8rem' }}>Full Name</th>
                                        <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.8rem' }}>Email Address</th>
                                        <th style={{ padding: '12px', textAlign: 'center', fontSize: '0.8rem' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.candidates.map(cand => (
                                        <tr key={cand.id} style={{ borderTop: '1px solid #eee' }}>
                                            <td style={{ padding: '12px', fontSize: '0.9rem' }}>{cand.first_name} {cand.last_name}</td>
                                            <td style={{ padding: '12px', fontSize: '0.8rem', color: '#666' }}>{cand.email}</td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                <button onClick={() => deleteItem('users', cand.id, cand.email)} style={{ color: '#dc2626', background: 'none', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>

                <div style={{ marginTop: '40px', padding: '20px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px' }}>
                    <h4 style={{ color: '#92400e', marginBottom: '10px' }}>🔐 Admin Security Override</h4>
                    <p style={{ fontSize: '0.9rem', color: '#b45309' }}>
                        Admins have full authority to remove any individual data point or clear the entire system.
                        <strong>Note:</strong> Deleting a candidate user also clears their session, but strictly removes only 'candidate' roles. HR and Admins are protected from mass deletion.
                    </p>
                </div>
            </div>
        </div>
    )
}
