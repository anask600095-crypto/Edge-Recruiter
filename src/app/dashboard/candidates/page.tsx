'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Header from '@/components/Header'

export default function CandidatesPage() {
    const [candidates, setCandidates] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [userRole, setUserRole] = useState<string | null>(null)
    const router = useRouter()
    const supabase = createClient()

    useEffect(() => {
        async function fetchData() {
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

            setUserRole(profile.role)

            // Fetch all candidates
            const { data: usersData, error: usersError } = await supabase
                .from('users')
                .select('*')
                .eq('role', 'candidate')
                .order('created_at', { ascending: false })

            if (usersError) {
                console.error('Error fetching candidates:', usersError)
                setLoading(false)
                return
            }

            // Fetch resumes for these candidates
            const candidateIds = usersData?.map(u => u.id) || []
            let resumesData: any[] = []

            if (candidateIds.length > 0) {
                const { data: res, error: resError } = await supabase
                    .from('resumes')
                    .select('*')
                    .in('user_id', candidateIds)

                if (resError) console.error('Error fetching resumes:', resError)
                resumesData = res || []
            }

            // Combine data manually
            const combinedData = usersData?.map(user => ({
                ...user,
                resumes: resumesData.filter(r => r.user_id === user.id)
            })) || []

            setCandidates(combinedData)
            setLoading(false)
        }
        fetchData()
    }, [router, supabase])

    if (loading) {
        return <div className="flex items-center justify-center min-h-screen">Loading...</div>
    }

    return (
        <div className="dashboard-container" style={{ paddingTop: '80px' }}>
            <Header />
            <main className="container" style={{ padding: '40px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <h1>Candidate Management</h1>
                    <span style={{ padding: '5px 15px', background: '#e0f0ff', color: '#0066cc', borderRadius: '20px', fontSize: '0.9rem', textTransform: 'uppercase' }}>
                        {userRole} Mode
                    </span>
                </div>

                <div style={{ background: 'white', borderRadius: '15px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #eee' }}>
                                <th style={{ padding: '15px 20px' }}>Candidate Name</th>
                                <th style={{ padding: '15px 20px' }}>Email</th>
                                <th style={{ padding: '15px 20px' }}>Uploaded CVs</th>
                            </tr>
                        </thead>
                        <tbody>
                            {candidates.length === 0 ? (
                                <tr>
                                    <td colSpan={3} style={{ padding: '40px', textAlign: 'center', color: '#888' }}>No candidates found.</td>
                                </tr>
                            ) : (
                                candidates.map(candidate => (
                                    <tr key={candidate.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '20px', fontWeight: 'bold', verticalAlign: 'top' }}>
                                            {candidate.first_name} {candidate.last_name}
                                            <div style={{ fontSize: '0.8rem', color: '#999', fontWeight: 'normal', marginTop: '5px' }}>
                                                Joined: {new Date(candidate.created_at).toLocaleDateString()}
                                            </div>
                                        </td>
                                        <td style={{ padding: '20px', verticalAlign: 'top' }}>{candidate.email}</td>
                                        <td style={{ padding: '20px' }}>
                                            {candidate.resumes && candidate.resumes.length > 0 ? (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    {candidate.resumes.map((res: any) => (
                                                        <div key={res.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f9fafb', padding: '10px 15px', borderRadius: '10px', border: '1px solid #eee' }}>
                                                            <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{res.file_name}</span>
                                                            <a
                                                                href={res.file_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                style={{
                                                                    fontSize: '0.8rem',
                                                                    padding: '4px 12px',
                                                                    background: '#2563eb',
                                                                    color: 'white',
                                                                    borderRadius: '5px',
                                                                    textDecoration: 'none',
                                                                    fontWeight: 'bold'
                                                                }}
                                                            >
                                                                View CV ↗
                                                            </a>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span style={{ fontSize: '0.8rem', color: '#999' }}>No CV uploaded</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </main>
        </div>
    )
}
