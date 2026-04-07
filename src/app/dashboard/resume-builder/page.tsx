'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'

export default function ResumeBuilderPage() {
    const [resumeText, setResumeText] = useState('')
    const [generatedResume, setGeneratedResume] = useState<any>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const supabase = createClient()

    const handleGenerate = async () => {
        setLoading(true)
        setError(null)
        try {
            const res = await fetch('/api/resume/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resumeText }),
            })

            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Something went wrong')

            setGeneratedResume(data)
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingTop: '80px' }}>
            <Header />
            <div className="container" style={{ padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <h1 style={{ color: '#003366', fontSize: '2.5rem' }}>AI Resume Builder</h1>
                    <p style={{ color: '#666' }}>Transform your professional experience into a winning resume.</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: generatedResume ? '1fr 1fr' : '1fr', gap: '30px' }}>
                    <div style={{ background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
                        <h3 style={{ marginBottom: '20px', color: '#003366' }}>Paste Your Current Resume</h3>
                        <textarea
                            value={resumeText}
                            onChange={(e) => setResumeText(e.target.value)}
                            style={{
                                width: '100%',
                                minHeight: '400px',
                                padding: '15px',
                                border: '1px solid #e0e0e0',
                                borderRadius: '10px',
                                fontSize: '0.95rem',
                                marginBottom: '20px',
                                fontFamily: 'inherit'
                            }}
                            placeholder="Paste your experience, education, and skills here..."
                        />
                        <button
                            onClick={handleGenerate}
                            disabled={loading || !resumeText}
                            className="btn"
                            style={{ width: '100%', padding: '15px', fontSize: '1.1rem' }}
                        >
                            {loading ? 'Generating...' : 'Enhance with AI'}
                        </button>
                        {error && <p style={{ color: 'red', marginTop: '10px', fontSize: '0.9rem' }}>{error}</p>}
                    </div>

                    {generatedResume && (
                        <div style={{ background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <h3 style={{ margin: 0, color: '#003366' }}>AI Enhanced Resume</h3>
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => {
                                        navigator.clipboard.writeText(JSON.stringify(generatedResume, null, 2))
                                        alert('Copied to clipboard!')
                                    }}
                                >
                                    Copy PDF Text
                                </button>
                            </div>
                            <div style={{
                                background: '#f9fafb',
                                padding: '20px',
                                borderRadius: '10px',
                                maxHeight: '500px',
                                overflowY: 'auto',
                                fontSize: '0.9rem',
                                color: '#333'
                            }}>
                                <pre style={{ whiteSpace: 'pre-wrap' }}>
                                    {JSON.stringify(generatedResume, null, 2)}
                                </pre>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
