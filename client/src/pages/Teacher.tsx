import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import Topbar from '../components/Topbar';

export default function Teacher() {
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.teacherAttempts().then(setAttempts).finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <Topbar label="Teacher Dashboard" />
      <div className="max-w-5xl mx-auto px-6 py-12">
        <h2 className="font-display text-3xl mb-1">Completed Attempts</h2>
        <p className="text-white/50 mb-8">Every student attempt, most recent first.</p>

        {loading && <div className="text-white/40">Loading…</div>}

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-white/40 text-xs uppercase border-b border-line">
                <th className="p-3">Student</th>
                <th className="p-3">Experiment</th>
                <th className="p-3">Score</th>
                <th className="p-3">Completed</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id} className="border-b border-line last:border-none">
                  <td className="p-3">{a.user.name}</td>
                  <td className="p-3">{a.experiment.title}</td>
                  <td className="p-3 font-mono">{a.score?.total ?? '—'}%</td>
                  <td className="p-3 text-white/50">{a.completedAt ? new Date(a.completedAt).toLocaleString() : '—'}</td>
                  <td className="p-3"><Link to={`/report/${a.id}`} className="text-teal">View report →</Link></td>
                </tr>
              ))}
              {!loading && attempts.length === 0 && (
                <tr><td colSpan={5} className="p-6 text-center text-white/30">No completed attempts yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
