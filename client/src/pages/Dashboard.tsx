import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Experiment } from '../types';
import { useAuth } from '../store/auth';
import Topbar from '../components/Topbar';

export default function Dashboard() {
  const { user } = useAuth();
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listExperiments().then(setExperiments).finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar label="Dashboard" />
      <div className="max-w-5xl mx-auto w-full px-6 py-12">
        <h2 className="font-display text-3xl mb-1">Welcome back, {user?.name}</h2>
        <p className="text-white/50 mb-10">Pick an experiment to enter the lab.</p>

        {user?.role !== 'STUDENT' && (
          <div className="card p-5 mb-8 flex items-center justify-between">
            <div>
              <div className="font-medium">Teacher tools</div>
              <div className="text-sm text-white/50">View every student's completed attempts and scores.</div>
            </div>
            <Link to="/teacher" className="border border-line rounded-lg px-4 py-2 text-sm hover:border-teal">
              Open teacher dashboard →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading && <div className="text-white/40">Loading experiments…</div>}
          {experiments.map((exp) => (
            <Link key={exp.slug} to={`/experiments/${exp.slug}`} className="card p-5 hover:border-tealdim transition block">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-white/40">{exp.category}</div>
              <h3 className="font-semibold mt-2">{exp.title}</h3>
              <p className="text-sm text-white/50 mt-2">{exp.difficulty} · {exp.durationMin} min</p>
            </Link>
          ))}
          {!loading && experiments.length === 0 && (
            <div className="text-white/40 text-sm">
              No experiments seeded yet. Run <code className="text-teal">npm run seed</code> in the server folder.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
