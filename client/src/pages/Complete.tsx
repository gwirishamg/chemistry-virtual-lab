import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import Topbar from '../components/Topbar';

interface AttemptDetail {
  attempt: any;
  experiment: any;
  trials: any[];
  observation: any;
  score: any;
}

function verdictFor(score: number) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Fair';
  return 'Needs Improvement';
}

export default function Complete() {
  const { attemptId } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState<AttemptDetail | null>(null);

  useEffect(() => {
    if (attemptId) api.getAttempt(Number(attemptId)).then(setData);
  }, [attemptId]);

  if (!data || !data.score) return <div className="min-h-screen"><Topbar /></div>;
  const s = data.score;

  const goods: string[] = [];
  const warns: string[] = [];
  if (data.trials.some((t) => true)) goods.push('Experiment completed from start to finish.');
  if (data.trials.length >= 2) goods.push(`Completed ${data.trials.length} titration trials.`);
  if (s.finalResult >= 0.8) goods.push('Final concentration matched the true value closely.');
  if (s.safetyViolations === 0) goods.push('No safety violations recorded.');
  if (goods.length === 0) goods.push('Experiment completed.');

  if (data.trials.length < 2) warns.push('Only one trial was run — repeat titrations improve reliability.');
  (s.mistakes as string[]).slice(0, 5).forEach((m) => warns.push(m));
  if (warns.length === 0) warns.push('No significant issues detected — nice work.');

  const bars: [string, number, number][] = [
    ['Procedure', s.procedure, 30],
    ['Accuracy', s.accuracy, 25],
    ['Safety', s.safety, 15],
    ['Observations', s.observations, 10],
    ['Calculations', s.calculations, 10],
    ['Final result', s.finalResult, 10],
  ];

  return (
    <div className="min-h-screen">
      <Topbar label="Practical Complete" />
      <div className="max-w-3xl mx-auto px-6 py-14">
        <div className="text-center mb-10">
          <div className="font-display text-[80px] font-bold leading-none bg-gradient-to-br from-teal to-pink bg-clip-text text-transparent">
            {s.total}%
          </div>
          <div className="text-white/50 font-mono mt-1">{verdictFor(s.total)}</div>
        </div>

        <div className="space-y-3.5 mb-9">
          {bars.map(([label, frac, weight]) => (
            <div key={label} className="grid grid-cols-[150px_1fr_50px] items-center gap-3 text-sm">
              <div className="text-white/50">{label} <span className="text-white/30">({weight}%)</span></div>
              <div className="h-2 rounded-full bg-panel2 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-teal to-pink" style={{ width: `${Math.round(frac * 100)}%` }} />
              </div>
              <div className="text-right font-mono">{Math.round(frac * 100)}%</div>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mb-9">
          <div className="card p-5">
            <h4 className="text-[#7fd6a0] font-semibold mb-2">✓ What went well</h4>
            <ul className="space-y-1.5">
              {goods.map((g, i) => <li key={i} className="text-sm text-white/60 border-b border-dashed border-line pb-1.5 last:border-none">{g}</li>)}
            </ul>
          </div>
          <div className="card p-5">
            <h4 className="text-amber font-semibold mb-2">⚠ To improve</h4>
            <ul className="space-y-1.5">
              {warns.map((w, i) => <li key={i} className="text-sm text-white/60 border-b border-dashed border-line pb-1.5 last:border-none">{w}</li>)}
            </ul>
          </div>
        </div>

        <div className="flex gap-3 justify-center flex-wrap">
          <Link to={`/report/${attemptId}`} className="bg-teal text-[#052220] font-semibold rounded-lg px-6 py-3">View Full Report</Link>
          <Link to={`/experiments/${data.experiment.slug}`} className="border border-line rounded-lg px-6 py-3">Try Again</Link>
          <button onClick={() => nav('/dashboard')} className="border border-line rounded-lg px-6 py-3">Back to Experiments</button>
        </div>
      </div>
    </div>
  );
}
