'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useRef, useEffect, useState } from 'react'
import Header from '@/components/Header'
import Link from 'next/link'

export default function DashboardPage() {
    const [user, setUser] = useState<any>(null)
    const [role, setRole] = useState<string | null>(null)
    const [applications, setApplications] = useState<any[]>([])
    const [resumes, setResumes] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [uploading, setUploading] = useState(false)
    const [now, setNow] = useState(new Date())
    const fileInputRef = useRef<HTMLInputElement>(null)
    const router = useRouter()
    const supabase = createClient()

    // Live Timer for Interview Unlocking
    useEffect(() => {
        const timer = setInterval(() => {
            setNow(new Date())
        }, 60000) // Update every minute
        return () => clearInterval(timer)
    }, [])

    useEffect(() => {
        async function getDashboardData() {
            const { data: { user }, error } = await supabase.auth.getUser()
            if (error || !user) {
                router.push('/login')
                return
            }

            setUser(user)

            console.log('Fetching profile for user ID:', user.id)
            const { data: profile, error: profileError } = await supabase
                .from('users')
                .select('*')
                .eq('id', user.id)
                .single()

            if (profileError) {
                console.error('Error fetching profile:', profileError)
            }

            if (profile) {
                console.log('Fetched profile:', profile)
                setRole(profile.role)

                if (profile.role === 'candidate') {
                    const { data: apps } = await supabase
                        .from('applications')
                        .select(`
                            *,
                            jobs (title)
                        `)
                        .eq('candidate_id', user.id)
                        .order('created_at', { ascending: false })

                    if (apps) setApplications(apps)

                    const { data: resList } = await supabase
                        .from('resumes')
                        .select('*')
                        .eq('user_id', user.id)
                        .order('created_at', { ascending: false })

                    if (resList) setResumes(resList)
                }
            }
            setLoading(false)
        }
        getDashboardData()
    }, [router, supabase])

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file || !user) {
            console.error('Upload skipped: No file or user not found', { file, user })
            return
        }

        console.log('Starting upload for file:', file.name, 'Size:', file.size)
        setUploading(true)
        try {
            const fileExt = file.name.split('.').pop()
            const fileName = `${user.id}-${Math.random()}.${fileExt}`
            const filePath = `${user.id}/${fileName}`

            console.log('Uploading to bucket: resumes, Path:', filePath)
            const { error: uploadError, data } = await supabase.storage
                .from('resumes')
                .upload(filePath, file)

            if (uploadError) {
                console.error('Supabase Storage Error:', uploadError)
                throw uploadError
            }
            console.log('Upload successful, data:', data)

            const { data: { publicUrl } } = supabase.storage
                .from('resumes')
                .getPublicUrl(filePath)

            const { error: dbError } = await supabase
                .from('resumes')
                .insert({
                    user_id: user.id,
                    file_url: publicUrl,
                    file_name: file.name
                })

            if (dbError) throw dbError

            // Refresh resumes
            const { data: resList } = await supabase
                .from('resumes')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })

            if (resList) setResumes(resList)
            alert('CV uploaded successfully!')
        } catch (err: any) {
            console.error('Error uploading:', err)
            alert('Upload failed: ' + err.message)
        } finally {
            setUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    if (loading) {
        return <div className="flex items-center justify-center min-h-screen">Loading...</div>
    }

    const isRecruiter = role === 'hr' || role === 'admin'

    return (
        <div className="dashboard-container" style={{ paddingTop: '80px' }}>
            <Header />

            <main>
                <section className="hero" style={{
                    padding: '60px 0',
                    background: isRecruiter ? 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                }}>
                    <div className="container">
                        <h1>{isRecruiter ? 'Recruiter Dashboard' : 'Candidate Dashboard'}</h1>
                        <p>
                            Welcome back, {user?.user_metadata?.first_name || user?.email}!
                            <span style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '10px', marginLeft: '10px' }}>
                                Role: {role || 'Loading...'}
                            </span>
                        </p>
                    </div>
                </section>

                <section className="container" style={{ padding: '40px 20px' }}>
                    {isRecruiter ? (
                        <>
                            <div className="process-steps" style={{ marginTop: '1rem' }}>
                                <div className="step">
                                    <div className="step-icon">👥</div>
                                    <h3>Candidates</h3>
                                    <Link href="/dashboard/candidates" style={{ color: '#2563eb', fontWeight: 'bold' }}>Manage All</Link>
                                </div>
                                <div className="step">
                                    <div className="step-icon">🔍</div>
                                    <h3>Find Candidate</h3>
                                    <Link href="/find-candidate" style={{ color: '#2563eb', fontWeight: 'bold' }}>Browse Now</Link>
                                </div>
                                <div className="step">
                                    <div className="step-icon">📝</div>
                                    <h3>Review</h3>
                                    <Link href="/evaluation" style={{ color: '#2563eb', fontWeight: 'bold' }}>Evaluate Results</Link>
                                </div>
                                <div className="step">
                                    <div className="step-icon">📅</div>
                                    <h3>Schedule</h3>
                                    <Link href="/schedule" style={{ color: '#2563eb', fontWeight: 'bold' }}>Set Schedule</Link>
                                </div>
                                {role === 'admin' && (
                                    <div className="step">
                                        <div className="step-icon">🔐</div>
                                        <h3>Admin Rights</h3>
                                        <Link href="/admin/control" style={{ color: '#dc2626', fontWeight: 'bold' }}>System Control</Link>
                                    </div>
                                )}
                            </div>
                            <div style={{ textAlign: 'center', margin: '3rem 0' }}>
                                <Link href="/dashboard/post-job" className="btn" style={{ padding: '1rem 3rem', fontSize: '1.1rem' }}>
                                    Post a New Job
                                </Link>
                            </div>
                        </>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: applications.length > 0 ? '1fr 2fr' : '1fr', gap: '30px' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}>
                                    <div style={{ fontSize: '2.5rem', marginBottom: '15px' }}>🚀</div>
                                    <h3>Find Your Next Role</h3>
                                    <p style={{ color: '#666', marginBottom: '20px', fontSize: '0.9rem' }}>Match with the best opportunities based on your skills.</p>
                                    {/* <Link href="/dashboard/cv-enhancer" className="btn" style={{ width: '100%', display: 'block', marginBottom: '10px', background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' }}>
                                        AI Resume Builder
                                    </Link> */}
                                    <Link href="/jobs" className="btn" style={{ width: '100%', display: 'block' }}>
                                        Browse Jobs
                                    </Link>

                                    <div style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '20px' }}>
                                        <h4 style={{ marginBottom: '10px' }}>Upload Your CV</h4>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleUpload}
                                            accept=".pdf,.doc,.docx"
                                            style={{ display: 'none' }}
                                        />
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={uploading}
                                            className="btn btn-secondary"
                                            style={{ width: '100%' }}
                                        >
                                            {uploading ? 'Uploading...' : 'Upload CV (PDF/DOC)'}
                                        </button>
                                    </div>

                                    {resumes.length > 0 && (
                                        <div style={{ marginTop: '20px', textAlign: 'left' }}>
                                            <h4 style={{ marginBottom: '10px', fontSize: '0.9rem' }}>Uploaded Resumes</h4>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                                {resumes.map(res => (
                                                    <div key={res.id} style={{ padding: '15px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <span style={{ fontSize: '1.2rem' }}>📄</span>
                                                                <div>
                                                                    <div style={{ fontWeight: '500', color: '#374151', fontSize: '0.9rem' }}>{res.file_name}</div>
                                                                    <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>Uploaded: {new Date(res.created_at).toLocaleDateString()}</div>
                                                                </div>
                                                            </div>
                                                            <a href={res.file_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8rem', color: '#2563eb', textDecoration: 'none', background: '#eff6ff', padding: '4px 10px', borderRadius: '4px' }}>View PDF</a>
                                                        </div>

                                                        {/* Status Section */}
                                                        <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>

                                                            {/* Rating Display */}
                                                            <div>
                                                                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '2px' }}>HR Rating</div>
                                                                <div style={{ display: 'flex' }}>
                                                                    {[1, 2, 3, 4, 5].map(star => (
                                                                        <span key={star} style={{ fontSize: '1rem', color: star <= (res.rating || 0) ? '#f59e0b' : '#e5e7eb' }}>★</span>
                                                                    ))}
                                                                </div>
                                                            </div>

                                                            {/* Interview Date Display */}
                                                            {res.interview_date ? (
                                                                <div style={{ textAlign: 'right' }}>
                                                                    <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '2px' }}>Interview Scheduled</div>
                                                                    <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#059669', background: '#d1fae5', padding: '4px 8px', borderRadius: '6px' }}>
                                                                        📅 {new Date(res.interview_date).toLocaleString()}
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div style={{ textAlign: 'right' }}>
                                                                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Status</div>
                                                                    <div style={{ fontSize: '0.8rem', color: '#9ca3af', fontStyle: 'italic' }}>Review Pending</div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {applications.length > 0 && (
                                <div style={{ background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}>
                                    <h3 style={{ marginBottom: '20px' }}>My Applications</h3>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                        {applications.map(app => {
                                            const interviewDate = app.interview_date ? new Date(app.interview_date) : null;
                                            // Allow interview to start if it's within 15 mins before or any time after the scheduled time
                                            const isTime = interviewDate && (now.getTime() >= (interviewDate.getTime() - (15 * 60 * 1000)));

                                            return (
                                                <div key={app.id} style={{ padding: '20px', border: '1px solid #eee', borderRadius: '15px', background: '#fcfcfc' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                                                        <div>
                                                            <h4 style={{ margin: 0, fontSize: '1.2rem', color: '#111827' }}>{app.jobs?.title}</h4>
                                                            <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>Applied on {new Date(app.created_at).toLocaleDateString()}</span>
                                                        </div>
                                                        <div style={{ textAlign: 'right' }}>
                                                            <div style={{ display: 'inline-block', fontSize: '0.75rem', fontWeight: 'bold', background: app.status === 'interview_scheduled' ? '#dcfce7' : '#e0f0ff', color: app.status === 'interview_scheduled' ? '#166534' : '#0066cc', padding: '4px 12px', borderRadius: '20px', textTransform: 'uppercase' }}>
                                                                {app.status.replace('_', ' ')}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '15px', borderRadius: '10px', border: '1px solid #f3f4f6' }}>
                                                        <div>
                                                            {app.ai_score > 0 && (
                                                                <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#4b5563' }}>
                                                                    AI Match Score: <span style={{ color: app.ai_score > 70 ? '#10b981' : '#f59e0b' }}>{app.ai_score}%</span>
                                                                </div>
                                                            )}
                                                            {app.rating > 0 && (
                                                                <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#4b5563', marginTop: '5px' }}>
                                                                    HR CV Rating:
                                                                    <span style={{ color: '#f59e0b', marginLeft: '5px' }}>
                                                                        {'★'.repeat(app.rating)}{'☆'.repeat(5 - app.rating)}
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {interviewDate && (
                                                                <div style={{ marginTop: '5px', color: '#374151', fontSize: '0.9rem' }}>
                                                                    📅 <strong>Interview:</strong> {interviewDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}, {interviewDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {app.status === 'interview_scheduled' && interviewDate && (
                                                            <div>
                                                                {isTime ? (
                                                                    <Link
                                                                        href={`/interview/${app.job_id}?appId=${app.id}`}
                                                                        className="btn"
                                                                        style={{ padding: '10px 20px', background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)' }}
                                                                    >
                                                                        Start AI Interview Now
                                                                    </Link>
                                                                ) : (
                                                                    <button
                                                                        disabled
                                                                        className="btn"
                                                                        style={{ padding: '10px 20px', background: '#9ca3af', cursor: 'not-allowed', opacity: 0.7 }}
                                                                    >
                                                                        Interview Locked
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {!isTime && interviewDate && (
                                                        <p style={{ margin: '10px 0 0', fontSize: '0.75rem', color: '#6b7280', textAlign: 'right', fontStyle: 'italic' }}>
                                                            * Button will enable 15 minutes before the scheduled time.
                                                        </p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <section className="features">
                    <div className="container">
                        <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>How it works</h2>
                        <div className="features-grid">
                            <div className="feature-card">
                                <h3>{isRecruiter ? 'AI Ranking' : 'Smart Matching'}</h3>
                                <p>{isRecruiter ? 'Automatically rank candidates by skill match.' : 'Get matched with jobs that fit your profile.'}</p>
                            </div>
                            <div className="feature-card">
                                <h3>{isRecruiter ? 'Save Time' : 'Easy Apply'}</h3>
                                <p>{isRecruiter ? 'Reduce screening time by 80%.' : 'Apply with one click using our AI tools.'}</p>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    )
}
