'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function Header() {
    const [role, setRole] = useState<string | null>(null)
    const router = useRouter()
    const supabase = createClient()

    useEffect(() => {
        async function getRole() {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data } = await supabase
                    .from('users')
                    .select('role')
                    .eq('id', user.id)
                    .single()
                if (data) setRole(data.role)
            }
        }
        getRole()
    }, [supabase])

    const handleSignOut = async () => {
        await supabase.auth.signOut()
        router.push('/login')
    }

    const isRecruiter = role === 'hr' || role === 'admin'

    return (
        <header style={{ width: '100%', backgroundColor: 'white', borderBottom: '1px solid #eee' }}>
            <nav className="container">
                <div className="logo">Edge Recruiter</div>
                <ul className="nav-links">
                    <li><Link href="/dashboard">Home</Link></li>
                    {!isRecruiter && (
                        <>
                            <li><Link href="/jobs">Browse Jobs</Link></li>
                            <li><Link href="/dashboard/cv-enhancer">CV Enhancer</Link></li>
                        </>
                    )}
                    {isRecruiter && (
                        <>
                            <li><Link href="/dashboard/candidates">Candidates</Link></li>
                            <li><Link href="/find-candidate">Find Candidate</Link></li>
                            <li><Link href="/evaluation">Evaluations</Link></li>
                            {role === 'admin' && <li><Link href="/admin/control" style={{ color: '#dc2626' }}>Admin</Link></li>}
                            <li><Link href="/schedule">Scheduling</Link></li>
                        </>
                    )}
                    <li>
                        <button onClick={handleSignOut} className="btn btn-secondary" style={{ padding: '5px 15px', fontSize: '14px', marginLeft: '10px' }}>
                            Sign Out
                        </button>
                    </li>
                </ul>
            </nav>
        </header>
    )
}
