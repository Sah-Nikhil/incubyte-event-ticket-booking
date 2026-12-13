import { Landing } from './Landing'
import { Admin } from './Admin'
import { Bookings } from './Bookings'
import { Events } from './Events'
import { Auth, Verify, VerificationNotice } from './Auth'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { Button } from './button'
import { session, request } from './http'

export default function Site() {
  const { pathname } = useLocation()
  const { data: user, isPending, error, refetch } = useQuery({ queryKey: ['session'], queryFn: session })
  const client = useQueryClient()
  const logout = useMutation({
    mutationFn: () => request('/auth/logout', {}),
    onSuccess: () => { client.removeQueries({ predicate: query => query.queryKey[0] !== 'session' }); client.setQueryData(['session'], null) },
  })
  if (isPending) return <p role="status" className="p-10">Opening Turnstile…</p>
  if (error) return <p role="alert" className="p-10">{error.message} <Button onClick={() => refetch()}>Retry</Button></p>
  return <>
    <header className="wrap flex items-center justify-between py-6">
      <Link to="/" className="brand flex items-center gap-2">
        <svg viewBox="0 0 40 40" width="36" aria-hidden="true">
          {[0,90,180,270].map(a => <path key={a} transform={`rotate(${a} 20 20)`} d="M2 5H24L31 12H9Z" fill="currentColor" />)}
        </svg>Turnstile
      </Link>
      <nav className={user ? 'member' : 'guest'}>
        {user ? <>
          <Link to="/events">Events</Link>
          <Link to="/bookings">My Bookings</Link>
          {user.role === 'admin' && <Link to="/admin">Manage events</Link>}
          <Button variant="outline" size="sm" disabled={logout.isPending} onClick={() => logout.mutate()}>Log out</Button>
        </> : <>
          <Button variant="ghost" asChild><Link to="/login">Log in</Link></Button>
          <Button asChild><Link to="/register">Create account</Link></Button>
        </>}
      </nav>
    </header>
    {logout.error && <p role="alert">{logout.error.message}</p>}
    <main>
      {pathname === '/' ? <Landing signedIn={!!user} /> : <Routes>
        <Route path="/verify" element={<Verify />} />

        <Route path="/login" element={user ? <Navigate to="/events" replace /> : <Auth />} />
        <Route path="/register" element={user ? <Navigate to="/events" replace /> : <Auth register />} />
        {user && <Route path="/bookings" element={<Bookings />} />}
        {user?.role === 'admin' && <Route path="/admin" element={<Admin />} />}
        {user && <Route path="/events" element={<>
          {!user.emailVerified && user.verificationAvailable !== false && <VerificationNotice />}
          <Events />
        </>} />}
        <Route path="*" element={<Navigate replace to={user ? '/' : '/login'} />} />
      </Routes>}
    </main>
  </>
}
