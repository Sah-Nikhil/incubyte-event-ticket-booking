import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import type { User } from '@turnstile/contracts'
import { Button } from './button'
import { request } from './http'

export function Auth({ register = false }: { register?: boolean }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [visible, show] = useState(false)
  const title = register ? 'Create account' : 'Log in'
  const login = useMutation({
    mutationFn: (form: FormData) => {
      const name = String(form.get('name') || '').trim()
      return request<{user: User}>(register ? '/auth/register' : '/auth/login', {
        email: form.get('email'), password: form.get('password'), ...(name && { name }),
      })
    },
    onSuccess: ({ user }) => {
      client.removeQueries({ predicate: query => query.queryKey[0] !== 'session' })
      client.setQueryData(['session'], user)
      navigate('/events', { replace: true })
    },
  })
  return <section className="auth">
    <form className="paper grid gap-5" onSubmit={e => {
      e.preventDefault()
      if (!login.isPending) login.mutate(new FormData(e.currentTarget))
    }}>
      <h1 className="text-4xl">{title}</h1>
      {register && <label>Name (optional)<input name="name" autoComplete="name" maxLength={100} /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <div className="relative">
        <label>Password<input className="pr-14" name="password" type={visible ? 'text' : 'password'} minLength={register ? 8 : 1} maxLength={128}
        placeholder={register ? 'At least 8 characters' : ''} autoComplete={register ? 'new-password' : 'current-password'} required /></label>
        <Button type="button" size="sm" variant="ghost" className="absolute bottom-1 right-1"
          aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => show(!visible)}>
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </div>
      {login.error && <p role="alert">{login.error.message}</p>}
      <Button disabled={login.isPending}>{login.isPending ? 'Please wait…' : title}</Button>
      <p>{register ? 'Already a member?' : 'New to Turnstile?'}{' '}
        <Link className="underline" to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create account'}</Link>
      </p>
    </form>
  </section>
}

export function Verify() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const client = useQueryClient()
  const { isPending, error } = useQuery({
    queryKey: ['verification', token], retry: false, staleTime: Infinity, gcTime: 0,
    queryFn: async () => {
      const verified = await request<User>('/auth/verify?token=' + encodeURIComponent(token))
      const current = client.getQueryData<User | null>(['session'])
      if (current && current.id === verified.id) client.setQueryData(['session'], verified)
      return true
    },
  })
  return <section className="auth">
    <div className="paper grid gap-5">
      <h1 className="text-4xl">{isPending ? 'Verifying email…' : error ? 'Verification failed' : 'Email verified'}</h1>
      {error && <p role="alert">{error.message} Sign in to request a new link.</p>}
      <Button asChild><Link replace to="/events">Continue</Link></Button>
    </div>
  </section>
}

export function VerificationNotice() {
  const resend = useMutation({mutationFn: () => request('/auth/resend', {})})
  return <aside className="wrap notice flex flex-wrap items-center justify-between gap-3">
    <p role="status">{resend.isSuccess ? 'New link sent. Check your inbox.' : 'Open the link in your email to verify your account.'}</p>
    {resend.error && <p role="alert">{resend.error.message}</p>}
    <Button size="sm" variant="outline" onClick={() => resend.mutate()} disabled={resend.isPending}>
      {resend.isPending ? 'Sending…' : 'Resend verification email'}
    </Button>
  </aside>
}
