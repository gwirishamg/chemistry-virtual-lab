import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Experiment } from '../types';
import Topbar from '../components/Topbar';

export default function Prep() {
  const { slug } = useParams();
  const nav = useNavigate();
  const [experiment, setExperiment] = useState<Experiment | null>(null);
  const [goggles, setGoggles] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (slug) api.getExperiment(slug).then(setExperiment);
  }, [slug]);

  async function enter() {
    if (!slug) return;
    setBusy(true);
    try {
      const data = await api.startExperiment(slug);
      if (!goggles) {
        await api.logAction(data.attemptId, 'entered_without_goggles', 'No safety goggles worn on entry.');
      }
      nav(`/lab/${data.attemptId}`, {
        state: { trueValue: data.trueValue, config: data.config, experiment },
      });
    } finally {
      setBusy(false);
    }
  }

  if (!experiment) return <div className="min-h-screen"><Topbar /></div>;

  return (
    <div className="min-h-screen">
      <Topbar label="Preparation" />
      <div className="max-w-3xl mx-auto px-6 py-12">
        <h2 className="font-display text-3xl">{experiment.title}</h2>
        <p className="text-white/50 mt-2">{experiment.category} · {experiment.difficulty} · {experiment.durationMin} min</p>

        <div className="grid sm:grid-cols-2 gap-4 mt-8">
          <div className="card p-5">
            <h3 className="font-mono text-[12px] uppercase tracking-wider text-teal mb-2">Objective</h3>
            <p className="text-sm text-white/70 leading-relaxed">{experiment.objective}</p>
          </div>
          <div className="card p-5">
            <h3 className="font-mono text-[12px] uppercase tracking-wider text-teal mb-2">Theory</h3>
            <p className="text-sm text-white/70 leading-relaxed">{experiment.theory}</p>
          </div>
          <div className="card p-5">
            <h3 className="font-mono text-[12px] uppercase tracking-wider text-teal mb-2">Apparatus</h3>
            <div className="flex flex-wrap gap-2">
              {experiment.apparatus.map((a) => (
                <span key={a} className="bg-panel2 border border-line rounded-md px-2.5 py-1 text-xs font-mono">{a}</span>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-mono text-[12px] uppercase tracking-wider text-teal mb-2">Chemicals</h3>
            <div className="flex flex-wrap gap-2">
              {experiment.chemicals.map((c) => (
                <span key={c} className="bg-panel2 border border-line rounded-md px-2.5 py-1 text-xs font-mono">{c}</span>
              ))}
            </div>
          </div>
          <div className="card p-5 sm:col-span-2 border-amber/30">
            <h3 className="font-mono text-[12px] uppercase tracking-wider text-amber mb-2">⚠ Safety</h3>
            <p className="text-sm text-white/70 leading-relaxed">{experiment.safetyNotes}</p>
          </div>
        </div>

        <div className="flex items-center justify-between mt-8 flex-wrap gap-4">
          <label className="flex items-center gap-2.5 card px-4 py-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={goggles} onChange={(e) => setGoggles(e.target.checked)} className="accent-teal" />
            Put on safety goggles before entering
          </label>
          <button
            onClick={enter}
            disabled={busy}
            className="bg-teal text-[#052220] font-semibold rounded-lg px-6 py-3 hover:bg-[#6fe3d1] transition"
          >
            Enter Laboratory →
          </button>
        </div>
      </div>
    </div>
  );
}
