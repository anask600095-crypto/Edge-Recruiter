'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import { useRouter } from 'next/navigation'

export default function CVEnhancer() {
    const [resumeText, setResumeText] = useState('')
    const [enhancedText, setEnhancedText] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const handleEnhance = async () => {
        if (!resumeText.trim()) {
            setError('Please enter some text to enhance.')
            return
        }

        setLoading(true)
        setError(null)

        try {
            const response = await fetch('/api/resume/enhance', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ resumeText }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Something went wrong')
            }

            setEnhancedText(data.enhancedText)
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const copyToClipboard = () => {
        navigator.clipboard.writeText(enhancedText)
        alert('Copied to clipboard!')
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-12">
            <Header />
            <main className="container mx-auto px-4 pt-24">
                <div className="max-w-4xl mx-auto">
                    <div className="mb-8 text-center">
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Resume Enhancer</h1>
                        <p className="text-gray-600">Paste your resume content below and let AI polish it for you.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Input Section */}
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <h2 className="text-lg font-semibold mb-4 text-gray-800">Original Resume</h2>
                            <textarea
                                className="w-full h-[500px] p-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all"
                                placeholder="Paste your resume text here..."
                                value={resumeText}
                                onChange={(e) => setResumeText(e.target.value)}
                            />
                            {error && (
                                <p className="mt-2 text-red-500 text-sm">{error}</p>
                            )}
                            <button
                                onClick={handleEnhance}
                                disabled={loading}
                                className={`mt-4 w-full py-3 px-4 rounded-lg text-white font-medium transition-all transform active:scale-95 ${loading
                                        ? 'bg-blue-400 cursor-not-allowed'
                                        : 'bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-blue-500/30'
                                    }`}
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Enhancing...
                                    </span>
                                ) : (
                                    'Enhance with AI'
                                )}
                            </button>
                        </div>

                        {/* Output Section */}
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-lg font-semibold text-gray-800">Enhanced Version</h2>
                                {enhancedText && (
                                    <button
                                        onClick={copyToClipboard}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                        Copy
                                    </button>
                                )}
                            </div>
                            <div className="relative">
                                <textarea
                                    readOnly
                                    className="w-full h-[500px] p-4 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 resize-none focus:outline-none"
                                    placeholder="Your enhanced resume will appear here..."
                                    value={enhancedText}
                                />
                                {!enhancedText && !loading && (
                                    <div className="absolute inset-0 flex items-center justify-center text-gray-400 pointer-events-none">
                                        <div className="text-center">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                                            </svg>
                                            <p>Waiting for input...</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    )
}
