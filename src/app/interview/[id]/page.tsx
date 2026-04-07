'use client'
import { useState, useEffect, useRef, use } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Mic, MicOff, Loader2, CheckCircle, Video } from 'lucide-react'
import ProctoringEngine from '@/utils/proctoring'

export default function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const jobId = resolvedParams.id;
    const searchParams = useSearchParams();
    const appId = searchParams.get('appId');
    const router = useRouter();

    const [messages, setMessages] = useState<{ role: string, content: string }[]>([])
    const [loading, setLoading] = useState(false)
    const [isListening, setIsListening] = useState(false)
    const [interimTranscript, setInterimTranscript] = useState('')
    const [appData, setAppData] = useState<any>(null)
    const [cameraError, setCameraError] = useState<string | null>(null)

    const videoRef = useRef<HTMLVideoElement>(null)
    const recognitionRef = useRef<any>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const supabase = createClient()

    useEffect(() => {
        if (!appId) { alert("Please apply first!"); router.push('/jobs'); return; }

        // 1. Fetch Job & Resume Data and Verify Schedule
        async function fetchInitialData() {
            const { data, error } = await supabase
                .from('applications')
                .select('*, jobs(*)')
                .eq('id', appId)
                .single();

            if (error || !data) {
                alert("Application not found.");
                router.push('/dashboard');
                return;
            }

            // Verify Schedule
            const now = new Date();
            const interviewDate = data.interview_date ? new Date(data.interview_date) : null;

            if (data.status !== 'interview_scheduled' || !interviewDate) {
                alert("This interview has not been scheduled by HR yet.");
                router.push('/dashboard');
                return;
            }

            const isTime = now.getTime() >= (interviewDate.getTime() - 15 * 60 * 1000);
            if (!isTime) {
                alert(`Your interview is scheduled for ${interviewDate.toLocaleString()}. Please come back then.`);
                router.push('/dashboard');
                return;
            }

            setAppData(data);
        }
        fetchInitialData();

        // Helper to stop all tracks
        const stopAllTracks = () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
        };

        // 2. Camera Setup with Error Handling
        const setupCamera = async () => {
            if (typeof window === 'undefined') return;

            // Give the browser/OS a moment to release hardware from any previous tabs
            await new Promise(resolve => setTimeout(resolve, 800));
            stopAllTracks();

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                setCameraError("Camera access not supported/secure. Use localhost or HTTPS.");
                return;
            }

            const tryGetStream = async (constraints: MediaStreamConstraints) => {
                try {
                    console.log("Attempting:", constraints);
                    const stream = await navigator.mediaDevices.getUserMedia(constraints);
                    streamRef.current = stream;
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                        await new Promise(resolve => setTimeout(resolve, 200));
                        await videoRef.current.play();
                    }
                    setCameraError(null);
                    return true;
                } catch (e: any) {
                    console.warn(`Failed (${e.name}):`, e.message);
                    return false;
                }
            };

            // Strategy 1: HD + Audio
            if (await tryGetStream({ video: { width: 1280, height: 720 }, audio: true })) return;

            // Strategy 2: Simple Video + Audio
            if (await tryGetStream({ video: true, audio: true })) return;

            // Strategy 3: Video ONLY (Important: Often the mic is busy, blocking the video)
            if (await tryGetStream({ video: true, audio: false })) {
                setCameraError("Camera started, but Microphone is in use by another app. Audio might not work.");
                return;
            }

            // Failure
            setCameraError("Hardware Conflict: Another app (Zoom/Teams/Chrome Tab) is locking your camera. Please close them and refresh.");
        };

        setupCamera();

        // 3. Proctoring Engine Setup
        const proctor = new ProctoringEngine({
            onFlag: (event: any) => {
                // Prepare to send this to backend later as per Requirement 6
                // For now, logging to console and tracking in current session
                console.log("[PROCTORING_UPDATE]:", event);
            }
        });
        proctor.start();

        // 4. Live Speech Recognition Setup
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;

            recognitionRef.current.onresult = (event: any) => {
                let liveText = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    liveText += event.results[i][0].transcript;
                }
                setInterimTranscript(liveText);
            };
        }

        return () => {
            // Cleanup stream on unmount
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [appId]);

    const speak = (text: string) => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace("[[INTERVIEW_OVER]]", ""));
        window.speechSynthesis.speak(utterance);
    }

    const saveInterviewAndExit = async (aiResponse: string) => {
        const scoreMatch = aiResponse.match(/Score:\s*(\d+)/);
        const finalScore = scoreMatch ? parseInt(scoreMatch[1]) : 65;

        const { error } = await supabase.from('applications').update({
            ai_score: finalScore,
            feedback: aiResponse.replace("[[INTERVIEW_OVER]]", ""),
            status: 'screened'
        }).eq('id', appId);

        if (!error) {
            alert("Interview Finished! Score saved to database.");
            router.push('/dashboard');
        }
    }

    const askAI = async (userText: string) => {
        setLoading(true);
        const history = [...messages, { role: 'user', content: userText }];
        setMessages(history);

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                body: JSON.stringify({
                    jobTitle: appData?.jobs?.title,
                    jobDescription: appData?.jobs?.description,
                    resumeText: appData?.resume_text,
                    transcript: history
                })
            });
            const data = await res.json();

            setMessages([...history, { role: 'ai', content: data.question }]);
            speak(data.question);

            if (data.question.includes("[[INTERVIEW_OVER]]")) {
                setTimeout(() => saveInterviewAndExit(data.question), 4000);
            }
        } catch (e) { console.error(e); }
        setLoading(false);
        setInterimTranscript('');
    }

    const toggleMic = () => {
        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
            if (interimTranscript) askAI(interimTranscript);
        } else {
            setInterimTranscript('');
            recognitionRef.current.start();
            setIsListening(true);
        }
    }

    return (
        <div style={{ padding: '30px', background: '#020617', minHeight: '100vh', color: '#f8fafc', fontFamily: 'sans-serif' }}>
            {/* Header Area */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', borderBottom: '1px solid #1e293b', paddingBottom: '15px' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem', color: '#38bdf8', margin: 0 }}>Edge AI Recruiter</h1>
                    <p style={{ color: '#94a3b8', margin: 0 }}>Candidate: {appData?.candidate_id?.slice(0, 8)} | Role: {appData?.jobs?.title}</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', color: '#22c55e' }}>
                    <div style={{ width: '10px', height: '10px', background: '#22c55e', borderRadius: '50%', animation: 'pulse 1.5s infinite' }}></div>
                    <span style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>LIVE INTERVIEW</span>
                </div>
            </div>

            <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '30px' }}>

                {/* Left Side: Video & Subtitles */}
                <div>
                    <div style={{ width: '100%', height: '480px', background: '#1e293b', borderRadius: '24px', overflow: 'hidden', border: '2px solid #334155', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
                        {cameraError ? (
                            <div style={{
                                position: 'absolute',
                                inset: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'rgba(15, 23, 42, 0.9)',
                                padding: '40px',
                                textAlign: 'center',
                                zIndex: 10
                            }}>
                                <Video size={60} color="#ef4444" style={{ marginBottom: '20px' }} />
                                <h3 style={{ color: '#ef4444', marginBottom: '10px' }}>Hardware Access Error</h3>
                                <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '20px' }}>{cameraError}</p>
                                <button
                                    onClick={() => window.location.reload()}
                                    style={{
                                        padding: '10px 25px',
                                        background: '#38bdf8',
                                        color: '#020617',
                                        border: 'none',
                                        borderRadius: '8px',
                                        fontWeight: 'bold',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Refresh Page
                                </button>
                            </div>
                        ) : (
                            <>
                                <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                <div style={{ position: 'absolute', top: '20px', left: '20px', background: 'rgba(239, 68, 68, 0.8)', padding: '5px 15px', borderRadius: '50px', fontSize: '0.7rem', fontWeight: 'bold' }}>REC</div>
                            </>
                        )}
                    </div>

                    {/* Live Transcription Box */}
                    <div style={{ marginTop: '20px', background: 'rgba(14, 165, 233, 0.05)', padding: '20px', borderRadius: '15px', border: '1px solid rgba(14, 165, 233, 0.2)', minHeight: '80px' }}>
                        <p style={{ margin: '0 0 10px', color: '#38bdf8', fontSize: '0.8rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Live Transcription</p>
                        <p style={{ margin: 0, fontSize: '1.2rem', color: '#e2e8f0' }}>{interimTranscript || "..."}</p>
                    </div>
                </div>

                {/* Right Side: AI Assistant */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ flex: 1, background: '#1e293b', borderRadius: '24px', padding: '40px', border: '1px solid #334155', display: 'flex', flexDirection: 'column', justifyContent: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                        {loading ? (
                            <div style={{ textAlign: 'center' }}><Loader2 className="animate-spin" size={50} color="#38bdf8" style={{ margin: '0 auto' }} /> <p style={{ marginTop: '15px', color: '#94a3b8' }}>AI is analyzing...</p></div>
                        ) : (
                            <h2 style={{ fontSize: '1.7rem', fontWeight: '300', lineHeight: '1.6', color: '#f1f5f9', textAlign: 'left' }}>
                                {messages[messages.length - 1]?.content || "Click the mic and say 'Hello' to start the interview"}
                            </h2>
                        )}
                    </div>

                    {/* Mic Control Block */}
                    <div style={{ textAlign: 'center', background: '#0f172a', padding: '35px', borderRadius: '24px', border: '1px solid #1e293b' }}>
                        <button
                            onClick={toggleMic}
                            disabled={loading}
                            style={{
                                width: '100px',
                                height: '100px',
                                borderRadius: '50%',
                                border: 'none',
                                background: isListening ? '#ef4444' : '#0ea5e9',
                                color: 'white',
                                cursor: 'pointer',
                                boxShadow: isListening ? '0 0 40px rgba(239, 68, 68, 0.4)' : '0 0 40px rgba(14, 165, 233, 0.4)',
                                transition: '0.4s all cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                                // Icon center karne ke liye ye lines hain:
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto'
                            }}
                        >
                            {isListening ? <MicOff size={45} /> : <Mic size={45} />}
                        </button>
                        <h3 style={{ marginTop: '25px', color: isListening ? '#ef4444' : '#94a3b8', letterSpacing: '1px', fontSize: '1rem' }}>
                            {isListening ? "STOP & SUBMIT" : "START SPEAKING"}
                        </h3>
                    </div>
                </div>
            </div>
        </div>
    )
}