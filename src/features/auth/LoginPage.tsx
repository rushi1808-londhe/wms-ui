import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import illustration from '../../assets/warehouse-illustration.svg';
import loader from '../../assets/wms-loader.svg';
import logo from '../../assets/wms-logo.svg';
import { ApiError } from '../../services/http';
import { useAuth } from './AuthContext';

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (status === 'signed-in') return <Navigate to="/" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await login(username.trim(), password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : '/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setError('Incorrect username or password.');
      else if (err instanceof ApiError && err.status === 429) setError('Too many attempts. Wait a minute and try again.');
      else setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <section className="login-art">
        <div>
          <h2>Every pallet, in its place.</h2>
          <p>Track slots, capacity and transfers across your warehouses.</p>
        </div>
        <img src={illustration} alt="Warehouse racks with pallets and a forklift" />
        <p>Warehouse Management System</p>
      </section>
      <main className="login-panel">
        <form onSubmit={submit} noValidate>
          <img src={logo} alt="WMS" />
          <h1>Sign in</h1>
          <p className="intro">Enter your username and password.</p>
          <label htmlFor="username">Username</label>
          <input id="username" maxLength={150} autoComplete="username" placeholder="Enter username" required
            value={username} onChange={(e) => setUsername(e.target.value)} disabled={busy} />
          <label htmlFor="password">Password</label>
          <input id="password" maxLength={128} type="password" autoComplete="current-password" placeholder="Enter password" required
            value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
          {error && <div className="form-error" role="alert">{error}</div>}
          <button type="submit" className="btn btn-primary btn-login" disabled={busy}>
            {busy ? <><img src={loader} alt="" width={22} height={22} /> Signing in…</> : 'Login'}
          </button>
        </form>
      </main>
    </div>
  );
}
