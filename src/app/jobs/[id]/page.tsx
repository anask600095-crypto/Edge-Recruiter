'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect, useState, use } from 'react'
import Header from '@/components/Header'

export default function JobDetailPage(props: { params: Promise<{ id: string }> }) {
    const params = use(props.params);
    const [job, setJob] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [applying, setApplying] = useState(false)
    const [resumeFile, setResumeFile] = useState<File | null>(null)
    const router = useRouter()
    const supabase = createClient()


    useEffect(() => {
        async function fetchJob() {
            const { data, error } = await supabase
                .from('jobs')
                .select('*')
                .eq('id', params.id)
                .single()

            if (data) setJob(data)
            setLoading(false)
        }
        fetchJob()
    }, [params.id])

    const handleApply = async () => {
        if (!resumeFile) {
            alert('Please upload your CV before applying.')
            return
        }

        setApplying(true)
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            router.push('/login')
            return
        }

        try {
            // Hum direct API ko file bhej rahe hain taake wo text extract kar sake
            const formData = new FormData();
            formData.append('file', resumeFile);
            formData.append('jobId', job.id);
            formData.append('userId', user.id);

            const res = await fetch('/api/apply', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();

            if (data.success) {
                alert('Application submitted successfully! HR will review your profile and schedule an interview if shortlisted.');
                router.push('/dashboard');
            } else {
                alert('Error: ' + data.error);
            }
        } catch (err: any) {
            alert('Error: ' + err.message);
        } finally {
            setApplying(false);
        }
    }

    if (loading) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Loading...</div>
    if (!job) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Job not found</div>



    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingTop: '80px' }}>
            <Header />
            <div className="container" style={{ padding: '60px 20px' }}>
                <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                    <div style={{ background: 'white', padding: '40px', borderRadius: '10px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)', marginBottom: '30px' }}>
                        <h1 style={{ color: '#2563eb', marginBottom: '15px' }}>{job.title}</h1>
                        <div style={{ marginBottom: '20px', color: '#666' }}>
                            <strong>Posted on:</strong> {new Date(job.created_at).toLocaleDateString()}
                        </div>

                        <h3>Description</h3>
                        <p style={{ lineHeight: '1.8', marginBottom: '30px', color: '#444' }}>{job.description}</p>

                        <h3>Requirements</h3>
                        <div style={{ marginBottom: '20px' }}>
                            {job.requirements?.map((req: string, i: number) => (
                                <span key={i} style={{ display: 'inline-block', background: '#e0f0ff', color: '#0066cc', padding: '8px 15px', borderRadius: '20px', marginRight: '10px', marginBottom: '10px' }}>
                                    {req}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div style={{ background: '#f0f7ff', padding: '40px', borderRadius: '10px', border: '1px solid #cfe2ff' }}>
                        <h3 style={{ marginBottom: '15px', color: '#004085' }}>Apply for this Position</h3>

                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '500', color: '#555' }}>Upload your CV (PDF or DOCX)</label>
                            <input
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    background: 'white',
                                    border: '1px solid #bdd6ee',
                                    borderRadius: '5px'
                                }}
                            />
                        </div>
                        <button
                            onClick={handleApply}
                            disabled={applying || !resumeFile}
                            className="btn"
                            style={{ width: '100%', padding: '15px', fontSize: '1.1rem', cursor: applying ? 'not-allowed' : 'pointer' }}
                        >
                            {applying ? 'Analyzing Resume...' : 'Submit Application'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}