import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import Topbar from '../components/Topbar';

export default function Report() {
  const { attemptId } = useParams();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (attemptId) api.getAttempt(Number(attemptId)).then(setData);
  }, [attemptId]);

  if (!data || !data.score) return <div className="min-h-screen"><Topbar /></div>;
  const { attempt, experiment, trials, observation, score, student } = data;
  const avgTitre = trials.length ? trials.reduce((s: number, t: any) => s + t.titre, 0) / trials.length : 0;
  const calcConc = (0.1 * avgTitre) / 25;

  function download() {
    const lines: string[] = [];
    lines.push(`PRACTICAL REPORT — ${experiment.title.toUpperCase()}`);
    lines.push(`Student: ${student?.name || ''}    Date: ${new Date(attempt.completedAt).toLocaleDateString()}`);
    lines.push(`Score: ${score.total}%`);
    lines.push('');
    lines.push('TRIAL DATA');
    trials.forEach((t: any) => lines.push(`Trial ${t.index}: initial ${t.initialReading.toFixed(2)} mL, final ${t.finalReading.toFixed(2)} mL, titre ${t.titre.toFixed(2)} mL`));
    lines.push(`Average titre: ${avgTitre.toFixed(2)} mL`);
    lines.push(`Calculated concentration: ${calcConc.toFixed(4)} mol/dm3`);
    lines.push('');
    lines.push('OBSERVATIONS');
    lines.push(`Initial appearance: ${observation?.initialObs || '-'}`);
    lines.push(`Endpoint colour change: ${observation?.colorChange || '-'}`);
    lines.push(`Conclusion: ${observation?.conclusion || '-'}`);
    lines.push('');
    lines.push('MISTAKES');
    (score.mistakes as string[]).forEach((m) => lines.push(`- ${m}`));

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'titration-practical-report.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen">
      <Topbar label="Practical Report" />
      <div className="bg-[#f6f2ea] text-[#1c1c1c] rounded-xl p-10 max-w-3xl mx-auto my-8">
        <h2 className="font-display text-2xl text-[#12211f]">Practical Report — {experiment.title}</h2>
        <p className="text-sm mt-2">
          <b>Student:</b> {student?.name} &nbsp;|&nbsp; <b>Duration:</b> {attempt.durationSec}s &nbsp;|&nbsp; <b>Score:</b> {score.total}%
        </p>

        <h4 className="uppercase text-xs tracking-wider text-[#5a6b5f] border-b border-[#d8d0c0] pb-1 mt-6 mb-2">Trial Data</h4>
        <table className="w-full text-xs border-collapse">
          <thead><tr><th className="border border-[#d8d0c0] p-1.5">Trial</th><th className="border border-[#d8d0c0] p-1.5">Initial</th><th className="border border-[#d8d0c0] p-1.5">Final</th><th className="border border-[#d8d0c0] p-1.5">Titre</th></tr></thead>
          <tbody>
            {trials.map((t: any) => (
              <tr key={t.index}>
                <td className="border border-[#d8d0c0] p-1.5">{t.index}</td>
                <td className="border border-[#d8d0c0] p-1.5">{t.initialReading.toFixed(2)}</td>
                <td className="border border-[#d8d0c0] p-1.5">{t.finalReading.toFixed(2)}</td>
                <td className="border border-[#d8d0c0] p-1.5">{t.titre.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm mt-2">Average titre: <b>{avgTitre.toFixed(2)} mL</b></p>

        <h4 className="uppercase text-xs tracking-wider text-[#5a6b5f] border-b border-[#d8d0c0] pb-1 mt-6 mb-2">Calculation</h4>
        <p className="text-sm">c(HCl) = 0.1000 × {avgTitre.toFixed(2)} ÷ 25.00 = <b>{calcConc.toFixed(4)} mol/dm³</b></p>
        <p className="text-sm">Student-recorded concentration: <b>{observation?.studentConcentration ?? '—'}</b></p>

        <h4 className="uppercase text-xs tracking-wider text-[#5a6b5f] border-b border-[#d8d0c0] pb-1 mt-6 mb-2">Observations</h4>
        <p className="text-sm"><b>Initial appearance:</b> {observation?.initialObs || '—'}</p>
        <p className="text-sm"><b>Endpoint colour change:</b> {observation?.colorChange || '—'}</p>

        <h4 className="uppercase text-xs tracking-wider text-[#5a6b5f] border-b border-[#d8d0c0] pb-1 mt-6 mb-2">Conclusion</h4>
        <p className="text-sm">{observation?.conclusion || '—'}</p>

        <h4 className="uppercase text-xs tracking-wider text-[#5a6b5f] border-b border-[#d8d0c0] pb-1 mt-6 mb-2">Mistakes &amp; Notes</h4>
        {score.mistakes.length ? (
          <ul className="text-sm list-disc pl-5">{score.mistakes.map((m: string, i: number) => <li key={i}>{m}</li>)}</ul>
        ) : <p className="text-sm">No procedural mistakes recorded.</p>}
      </div>
      <div className="flex justify-center gap-3 pb-14">
        <button onClick={download} className="bg-teal text-[#052220] font-semibold rounded-lg px-6 py-3">Download Report (.txt)</button>
        <Link to={`/complete/${attemptId}`} className="border border-line rounded-lg px-6 py-3">← Back to Results</Link>
      </div>
    </div>
  );
}
