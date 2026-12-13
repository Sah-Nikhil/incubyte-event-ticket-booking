import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, Route, Routes } from 'react-router'
import { Button } from './button'
import { session } from './http'

export default function Site() {
  const { data: user, isPending, error, refetch } = useQuery({ queryKey: ['session'], queryFn: session })
  if (isPending) return <p role="status" className="p-10">Opening Turnstile…</p>
  if (error) return <p role="alert" className="p-10">{error.message} <Button onClick={() => refetch()}>Retry</Button></p>
  return <>
    <header className="wrap flex items-center justify-between py-6">
      <Link to="/" className="brand flex items-center gap-2">
        <svg viewBox="0 0 40 40" width="36" aria-hidden="true">
          {[0,90,180,270].map(a => <path key={a} transform={`rotate(${a} 20 20)`} d="M2 5H24L31 12H9Z" fill="currentColor" />)}
        </svg>Turnstile
      </Link>
      <nav className="flex items-center gap-1">
        {!user && <>
          <Button variant="ghost" asChild><Link to="/login">Log in</Link></Button>
          <Button asChild><Link to="/register">Create account</Link></Button>
        </>}
      </nav>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<h1>Turnstile</h1>} />
        <Route path="/login" element={<h1>Log in</h1>} />
        <Route path="*" element={<Navigate replace to={user ? '/' : '/login'} />} />
      </Routes>
    </main>
  </>
}
