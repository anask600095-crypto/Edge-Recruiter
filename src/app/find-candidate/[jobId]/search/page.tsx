'use client'

import { createClient } from '@/utils/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState, use } from 'react'
import Header from '@/components/Header'

export default function CandidateSearchPage(props: { params: Promise<{ jobId: string }> }) {
    const params = use(props.params);
    const [job, setJob] = useState<any>(null)
    const [candidates, setCandidates] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [searching, setSearching] = useState(false)

    const router = useRouter()
    const supabase = createClient()

    useEffect(() => {
        async function fetchJobAndCandidates() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                router.push('/login')
                return
            }

            const { data: jobData } = await supabase
                .from('jobs')
                .select('*')
                .eq('id', params.jobId)
                .single()

            if (jobData) {
                setJob(jobData)
                // Trigger initial search
                handleSearch(jobData.requirements || [])
            } else {
                setLoading(false)
            }
        }
        fetchJobAndCandidates()
    }, [params.jobId])

    const handleSearch = async (requirements: string[]) => {
        setSearching(true)
        try {
            // 1. Fetch all internal candidates
            const { data: userData, error: userError } = await supabase
                .from('users')
                .select('*')
                .eq('role', 'candidate')

            if (userError) throw userError

            // 2. Fetch applications ONLY for this jobId to get job-specific CVs
            const { data: jobAppData, error: appError } = await supabase
                .from('applications')
                .select('*')
                .eq('job_id', params.jobId)

            if (appError) throw appError

            // 3. Fetch generic resumes for fallback/discovery
            const { data: resumeData, error: resumeError } = await supabase
                .from('resumes')
                .select('*')

            if (resumeError) throw resumeError

            const mappedCandidates = userData.map(user => {
                const userResumes = resumeData.filter(r => r.user_id === user.id)
                const existingApp = jobAppData?.find(a => a.candidate_id === user.id)

                // CRITICAL: Use the CV the candidate used for THIS SPECIFIC JOB if available
                const jobSpecificResume = existingApp?.resume_url
                const fallbackResume = userResumes[0]?.file_url
                const activeResume = jobSpecificResume || fallbackResume

                // Calculate match score based on requirements
                let score = 50 // Base score
                if (requirements.length > 0) {
                    const matchCount = requirements.filter(req =>
                        user.first_name?.toLowerCase().includes(req.toLowerCase()) ||
                        user.last_name?.toLowerCase().includes(req.toLowerCase()) ||
                        (jobSpecificResume && jobSpecificResume.toLowerCase().includes(req.toLowerCase())) ||
                        (fallbackResume && fallbackResume.toLowerCase().includes(req.toLowerCase()))
                    ).length
                    score += Math.min(45, (matchCount / requirements.length) * 50)
                }

                // Boost score if they already applied to this job
                if (existingApp) score += 5;

                return {
                    id: user.id,
                    name: `${user.first_name || ''} ${user.last_name || ''}`,
                    email: user.email,
                    headline: existingApp ? `Applied Candidate` : (userResumes.length > 0 ? `Potential Candidate` : 'New Candidate'),
                    matchScore: Math.min(100, Math.floor(score)),
                    resume_url: activeResume,
                    status: existingApp?.status || 'unapplied',
                    appId: existingApp?.id,
                    hasAppliedToThis: !!existingApp
                }
            })

            // Filter: User wants to see candidates who have a CV
            // "jis jis ny cv upload ki hai waha bhi dekh sky"
            const eligibleCandidates = mappedCandidates.filter(c => c.resume_url)

            // Sort: Prioritize those who applied to THIS job specifically, then by match score
            setCandidates(eligibleCandidates.sort((a, b) => {
                if (a.hasAppliedToThis && !b.hasAppliedToThis) return -1;
                if (!a.hasAppliedToThis && b.hasAppliedToThis) return 1;
                return b.matchScore - a.matchScore;
            }))

        } catch (error) {
            console.error('Database Search error:', error)
        } finally {
            setSearching(false)
            setLoading(false)
        }
    }

    const handleShortlist = async (candidate: any) => {
        try {
            if (candidate.status === 'unapplied') {
                // Create new application
                const { error } = await supabase
                    .from('applications')
                    .insert({
                        job_id: params.jobId,
                        candidate_id: candidate.id,
                        status: 'screened',
                        resume_url: candidate.resume_url,
                        resume_text: "Shortlisted from candidate search."
                    })
                if (error) throw error
                alert(`${candidate.name} has been shortlisted!`)
            } else {
                // Update existing
                const { error } = await supabase
                    .from('applications')
                    .update({ status: 'screened' })
                    .eq('id', candidate.appId)
                if (error) throw error
                alert(`Status updated to shortlisted for ${candidate.name}`)
            }
            // Refresh results
            handleSearch(job?.requirements || [])
        } catch (err: any) {
            alert('Error shortlisting: ' + err.message)
        }
    }

    if (loading) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Loading...</div>
    if (!job) return <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>Job not found</div>

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingTop: '80px' }}>
            <Header />
            <div className="container" style={{ padding: '40px 20px' }}>
                <div style={{ marginBottom: '30px' }}>
                    <h1 style={{ color: '#003366', marginBottom: '10px' }}>Candidate Search: {job.title}</h1>
                    <p style={{ color: '#666' }}>Finding candidates from internal database matching: {job.requirements?.join(', ')}</p>
                </div>



                {searching ? (
                    <div style={{ textAlign: 'center', padding: '60px' }}>
                        <div className="loader" style={{ marginBottom: '20px' }}>Scanning Database...</div>
                        <p>Fetching matching candidates...</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '25px' }}>
                        {candidates.map((cand) => (
                            <div key={cand.id} style={{ background: 'white', padding: '25px', borderRadius: '15px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)', border: '1px solid #eee' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                    <div style={{ background: '#2563eb', color: 'white', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                        {cand.matchScore}% Match
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: '#666', fontWeight: 'bold', textTransform: 'uppercase' }}>
                                        {cand.status === 'unapplied' ? 'New' : cand.status}
                                    </div>
                                </div>
                                <h3 style={{ color: '#003366', fontSize: '1.2rem', marginBottom: '5px' }}>{cand.name}</h3>
                                <p style={{ color: '#666', fontSize: '0.85rem', marginBottom: '15px' }}>{cand.email}</p>
                                <p style={{ color: '#444', fontSize: '0.9rem', marginBottom: '15px' }}>{cand.headline}</p>

                                <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                                    {cand.resume_url ? (
                                        <a
                                            href={cand.resume_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-secondary"
                                            style={{ flex: 1, fontSize: '0.8rem', textAlign: 'center', textDecoration: 'none' }}
                                        >
                                            View CV
                                        </a>
                                    ) : (
                                        <button disabled className="btn btn-secondary" style={{ flex: 1, fontSize: '0.8rem', opacity: 0.5 }}>No CV</button>
                                    )}
                                    <button
                                        className="btn"
                                        style={{
                                            flex: 1,
                                            fontSize: '0.8rem',
                                            background: cand.status === 'screened' ? '#10b981' : '#2563eb'
                                        }}
                                        onClick={() => handleShortlist(cand)}
                                        disabled={cand.status === 'screened' || cand.status === 'interview_scheduled'}
                                    >
                                        {cand.status === 'screened' || cand.status === 'interview_scheduled' ? 'Shortlisted' : 'Shortlist'}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {candidates.length === 0 && !searching && (
                    <p style={{ textAlign: 'center', color: '#666', marginTop: '40px' }}>No candidates found for these requirements.</p>
                )}
            </div>
        </div>
    )
}
