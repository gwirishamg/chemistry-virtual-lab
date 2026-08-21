import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import Topbar from '../components/Topbar';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('teacher@lab.local');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      nav('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <div className="flex-1 flex items-center justify-center px-6">
        <form onSubmit={submit} className="card p-8 w-full max-w-sm">
          <h2 className="font-display text-2xl mb-1">Log in</h2>
          <p className="text-white/50 text-sm mb-6">Seeded demo account: teacher@lab.local / password123</p>
          {error && <div className="text-sm text-[#e8735f] mb-4">{error}</div>}
          <label className="block text-sm text-white/60 mb-1.5">Email</label>
          <input
            className="w-full bg-panel2 border border-line rounded-lg px-3 py-2.5 mb-4 outline-none focus:border-teal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
          />
          <label className="block text-sm text-white/60 mb-1.5">Password</label>
          <input
            className="w-full bg-panel2 border border-line rounded-lg px-3 py-2.5 mb-6 outline-none focus:border-teal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
          />
          <button disabled={busy} className="w-full bg-teal text-[#052220] font-semibold rounded-lg py-3 hover:bg-[#6fe3d1] transition">
            {busy ? 'Logging in…' : 'Log in'}
          </button>
          <p className="text-sm text-white/50 mt-5 text-center">
            No account? <Link to="/register" className="text-teal">Register</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
