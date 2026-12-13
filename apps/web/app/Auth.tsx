import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import type { User } from '@turnstile/contracts'
import { Button } from './button'
import { request } from './http'

export function Auth({ register = false }: { register?: boolean }) {
  const client = useQueryClient()
  const navigate = useNavigate()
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
      <label>Password<input name="password" type="password" minLength={register ? 8 : 1} maxLength={128}
        placeholder={register ? 'At least 8 characters' : ''} autoComplete={register ? 'new-password' : 'current-password'} required /></label>
      {login.error && <p role="alert">{login.error.message}</p>}
      <Button disabled={login.isPending}>{login.isPending ? 'Please wait…' : title}</Button>
      <p>{register ? 'Already a member?' : 'New to Turnstile?'}{' '}
        <Link className="underline" to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create account'}</Link>
      </p>
    </form>
  </section>
}
