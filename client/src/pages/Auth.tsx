import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errFields, errMsg } from '../api';
import { ErrorNote, Field } from '../components/ui';
import { useAuth } from '../context/AuthContext';

function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const hasDraft = typeof window !== 'undefined' && !!sessionStorage.getItem('wl_draft');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errMsg(err));
      setFields(errFields(err));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card !p-7">
        <h1 className="text-2xl font-extrabold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
        <p className="mt-1 text-sm text-muted">
          {hasDraft ? 'Your trip idea is saved. Continue to pick up where you left off.' : isLogin ? 'Sign in to see your trips.' : 'It is free, and your trips stay saved.'}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {!isLogin && (
            <Field label="Your name" htmlFor="name" error={fields.name}>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </Field>
          )}
          <Field label="Email" htmlFor="email" error={fields.email}>
            <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Field label="Password" htmlFor="password" error={fields.password} hint={isLogin ? undefined : 'Use at least 8 characters.'}>
            <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? 'current-password' : 'new-password'} />
          </Field>
          <ErrorNote message={error} />
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'One moment' : isLogin ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          {isLogin ? 'New here? ' : 'Already have an account? '}
          <Link className="font-semibold text-lagoon-700 underline" to={isLogin ? '/register' : '/login'} state={{ from }}>
            {isLogin ? 'Create an account' : 'Sign in'}
          </Link>
        </p>
      </div>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
