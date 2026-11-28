import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errFields, errMsg } from '../api';
import { ErrorNote, Field } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError(null); setSaved(false); setFields({});
    try {
      const r = await api.patch<{ user: User }>('/auth/me', { name });
      setUser(r.user);
      setSaved(true);
    } catch (err) {
      setError(errMsg(err));
      setFields(errFields(err));
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-3xl font-extrabold">Profile</h1>
      <form onSubmit={save} className="card space-y-4" noValidate>
        <Field label="Name" htmlFor="pname" error={fields.name}>
          <input id="pname" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email" htmlFor="pemail">
          <input id="pemail" className="input opacity-70" value={user?.email ?? ''} readOnly />
        </Field>
        <ErrorNote message={error} />
        {saved && <p className="text-sm font-medium text-mint-700" role="status">Name saved.</p>}
        <button className="btn-primary">Save changes</button>
      </form>
      <div className="card flex items-center justify-between gap-4">
        <p className="text-sm text-muted">Sign out on this device.</p>
        <button className="btn-soft" onClick={async () => { await logout(); navigate('/'); }}>Sign out</button>
      </div>
    </div>
  );
}
