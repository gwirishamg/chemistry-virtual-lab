import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { currentPH, flaskColor, concentrationFromTitre } from '../lib/chemistry';
import { Experiment, TitrationConfig, Trial } from '../types';
import Topbar from '../components/Topbar';

interface LabLocationState {
  trueValue: number;
  config: TitrationConfig;
  experiment: Experiment;
}

function fmtClock(totalSec: number) {
  const h = Math.floor(totalSec / 3600).toString().padStart(2, '0');
  const m = Math.floor((totalSec % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSec % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function Lab() {
  const { attemptId } = useParams();
  const nav = useNavigate();
  const location = useLocation();
  const locState = location.state as LabLocationState | undefined;

  // If the page was refreshed, location.state is gone. A titration attempt needs a
  // fresh trueValue to simulate, so send the student back to start a clean attempt.
  useEffect(() => {
    if (!locState) nav('/dashboard', { replace: true });
  }, [locState, nav]);

  if (!locState) return null;
  const { trueValue, config, experiment } = locState;
  const id = Number(attemptId);

  const [elapsed, setElapsed] = useState(0);
  const [rinsed, setRinsed] = useState(false);
  const [burette, setBurette] = useState({ filled: false, level: 0, initialReading: null as number | null });
  const [flask, setFlask] = useState({ hasAnalyte: false, hasIndicator: false, volumeAdded: 0 });
  const [pipetteUsed, setPipetteUsed] = useState(false);
  const [trials, setTrials] = useState<Trial[]>([]);
  const [log, setLog] = useState<{ time: string; text: string; kind: 'info' | 'warn' | 'error' }[]>([]);
  const tapInterval = useRef<number | null>(null);

  const [nb, setNb] = useState({ initialObs: '', colorChange: '', conclusion: '', studentConcentration: '' });
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  function pushLog(text: string, kind: 'info' | 'warn' | 'error' = 'info') {
    setLog((l) => [{ time: fmtClock(elapsed), text, kind }, ...l].slice(0, 8));
  }

  const pH = currentPH(trueValue, flask.volumeAdded, config);
  const color = flaskColor(flask.hasIndicator, pH, config);

  const canTitrate = burette.filled && burette.initialReading !== null && flask.hasAnalyte;
  const canRecordFinal = canTitrate && flask.volumeAdded > 0;

  async function handleRinse() {
    setRinsed(true);
    pushLog('Rinsed the burette with a small volume of NaOH.');
    await api.logAction(id, 'rinse_burette');
  }

  async function handleFill() {
    if (!rinsed) pushLog('Filled the burette before rinsing it — trace water may dilute the titrant.', 'warn');
    setBurette({ filled: true, level: 0, initialReading: null });
    setFlask((f) => ({ ...f, volumeAdded: 0 }));
    pushLog('Filled the burette to the 0.00 mL mark with NaOH.');
    await api.logAction(id, 'fill_burette');
  }

  function handleInitialReading() {
    const err = Math.random() * 0.06 - 0.03;
    const reading = +(burette.level + err).toFixed(2);
    setBurette((b) => ({ ...b, initialReading: reading }));
    pushLog(`Recorded initial burette reading: ${reading.toFixed(2)} mL.`);
  }

  async function handlePipette() {
    if (flask.hasAnalyte) return;
    setFlask({ hasAnalyte: true, hasIndicator: false, volumeAdded: 0 });
    setPipetteUsed(true);
    pushLog('Pipetted 25.00 mL of unknown HCl into the conical flask.');
    await api.logAction(id, 'pipette_analyte');
  }

  async function handleIndicator() {
    setFlask((f) => ({ ...f, hasIndicator: true }));
    pushLog('Added 2–3 drops of phenolphthalein indicator.');
    await api.logAction(id, 'add_indicator');
  }

  function addTitrant(amount: number) {
    if (!canTitrate) return;
    setFlask((f) => ({ ...f, volumeAdded: +(f.volumeAdded + amount).toFixed(2) }));
    setBurette((b) => ({ ...b, level: +(b.level + amount).toFixed(2) }));
  }

  function startTap() {
    if (!canTitrate || tapInterval.current) return;
    tapInterval.current = window.setInterval(() => addTitrant(0.35), 140);
  }
  function stopTap() {
    if (tapInterval.current) {
      clearInterval(tapInterval.current);
      tapInterval.current = null;
    }
  }

  async function handleRecordFinal() {
    const overshoot = color.overshoot;
    if (!flask.hasIndicator) pushLog('Recorded a reading with no indicator in the flask — the endpoint could not be seen.', 'warn');
    else if (!color.near) pushLog('Recorded the final reading well before any colour change.', 'warn');
    else if (overshoot) pushLog('Overshot the endpoint — the flask turned deep magenta.', 'warn');

    const err = Math.random() * 0.06 - 0.03;
    const finalReading = +((burette.initialReading || 0) + flask.volumeAdded + err).toFixed(2);
    const titre = +(finalReading - (burette.initialReading || 0)).toFixed(2);
    const trial: Trial = {
      index: trials.length + 1,
      initialReading: burette.initialReading || 0,
      finalReading,
      titre,
      hadIndicator: flask.hasIndicator,
      overshot: overshoot,
    };
    setTrials((t) => [...t, trial]);
    pushLog(`Trial ${trial.index} complete — titre ${titre.toFixed(2)} mL.`);

    await api.logTrial(id, {
      initialReading: trial.initialReading,
      finalReading: trial.finalReading,
      hadIndicator: trial.hadIndicator,
      overshot: trial.overshot,
    });

    setFlask({ hasAnalyte: false, hasIndicator: false, volumeAdded: 0 });
    setBurette((b) => ({ ...b, initialReading: null }));
  }

  const avgTitre = useMemo(() => (trials.length ? trials.reduce((s, t) => s + t.titre, 0) / trials.length : 0), [trials]);
  const calcConc = avgTitre > 0 ? concentrationFromTitre(avgTitre, config) : 0;

  async function handleFinish() {
    setFinishing(true);
    try {
      await api.saveObservation(id, {
        initialObs: nb.initialObs,
        colorChange: nb.colorChange,
        conclusion: nb.conclusion,
        studentConcentration: nb.studentConcentration ? parseFloat(nb.studentConcentration) : null,
      });
      await api.completeAttempt(id);
      nav(`/complete/${id}`);
    } finally {
      setFinishing(false);
    }
  }

  const buretteHeightPct = Math.max(0, Math.min(100, (burette.level / 50) * 100));
  const flaskFillPct = flask.hasAnalyte ? Math.min(90, 20 + (25 + flask.volumeAdded) / 1.3) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar label={`In Laboratory · ⏱ ${fmtClock(elapsed)}`} />
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_320px]">
        {/* Left column */}
        <div className="border-r border-line p-4.5 p-[18px] overflow-y-auto max-h-[calc(100vh-61px)]">
          <div className="font-mono text-[11px] uppercase tracking-wider text-white/40 mb-2.5">Apparatus &amp; Reagents</div>
          <ToolBtn done={rinsed} onClick={handleRinse} icon="🧴" label="Rinse burette with NaOH" sub="Removes residual water" />
          <ToolBtn done={burette.filled} disabled={!rinsed} onClick={handleFill} icon="⬆️" label="Fill burette with NaOH" sub="0.1000 mol/dm³ standard" />
          <ToolBtn done={burette.initialReading !== null} disabled={!burette.filled} onClick={handleInitialReading} icon="📏" label="Record initial reading" sub="Read the meniscus" />
          <ToolBtn done={flask.hasAnalyte} onClick={handlePipette} icon="🧪" label="Pipette 25.00 mL HCl" sub="Unknown analyte" />
          <ToolBtn done={flask.hasIndicator} disabled={!flask.hasAnalyte} onClick={handleIndicator} icon="💧" label="Add phenolphthalein" sub="2–3 drops" />

          <div className="font-mono text-[11px] uppercase tracking-wider text-white/40 mt-5 mb-2.5">Procedure</div>
          <ul className="text-[12.5px] text-white/50 space-y-1.5">
            <Check done={rinsed} label="Rinse burette" />
            <Check done={burette.filled} label="Fill burette with titrant" />
            <Check done={burette.initialReading !== null} label="Record initial reading" />
            <Check done={flask.hasAnalyte} label="Pipette 25 mL analyte" />
            <Check done={flask.hasIndicator} label="Add indicator" />
            <Check done={trials.length > 0} label="Titrate to endpoint" />
            <Check done={trials.length >= 2} label="Repeat for 2+ trials" />
          </ul>
        </div>

        {/* Center */}
        <div className="p-5 flex flex-col">
          <div className="flex-1 card min-h-[420px] flex flex-col items-center justify-end p-6 relative">
            <div className="absolute top-4 left-5 right-5 flex justify-between font-mono text-xs text-white/40">
              <span>Trial {trials.length + (burette.initialReading !== null ? 1 : 0)} {trials.length ? `· ${trials.length} completed` : ''}</span>
              <span>Analyte: unknown HCl</span>
            </div>

            <div className="flex items-end justify-center gap-16 z-10">
              <div className="flex flex-col items-center">
                <div className="w-[26px] h-[230px] border-2 border-[#3a5459] rounded-md relative overflow-hidden bg-white/[0.02]">
                  <div
                    className="absolute bottom-0 left-0 right-0 transition-all duration-200"
                    style={{ height: `${buretteHeightPct}%`, background: 'linear-gradient(180deg,#e3f5ef,#b7e7db)' }}
                  />
                </div>
                <div className="w-2.5 h-3.5 bg-[#3a5459] mx-auto rounded-b" />
                <div className="mt-2.5 font-mono text-[13px] text-white/50 text-center">
                  Burette<br />
                  <b className="text-[15px] text-white">{burette.filled ? (50 - burette.level).toFixed(2) : '—'} mL</b>
                </div>
              </div>

              <div className="flex flex-col items-center">
                <svg viewBox="0 0 120 110" width="120" height="110">
                  <path
                    d="M45 8 H75 V38 L100 92 Q102 100 92 100 H28 Q18 100 20 92 L45 38 Z"
                    fill="none" stroke="#3a5459" strokeWidth="2.5" strokeLinejoin="round"
                  />
                  <clipPath id="flaskClip">
                    <path d="M45 8 H75 V38 L100 92 Q102 100 92 100 H28 Q18 100 20 92 L45 38 Z" />
                  </clipPath>
                  <rect x="10" y={110 - flaskFillPct} width="100" height={flaskFillPct} fill={color.hex} clipPath="url(#flaskClip)" style={{ transition: 'y .25s ease, fill .3s ease' }} />
                </svg>
                <div className="mt-2.5 font-mono text-[12.5px] text-white/50 text-center">
                  Flask · <b className="text-white">{flask.hasAnalyte ? color.label : 'empty'}</b><br />
                  Titrant added: <b className="text-white">{flask.volumeAdded.toFixed(2)} mL</b>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 justify-center mt-6 z-10">
              <CtrlBtn disabled={!canTitrate} onClick={() => addTitrant(0.05)}>Add drop (0.05 mL)</CtrlBtn>
              <CtrlBtn disabled={!canTitrate} onClick={() => addTitrant(1.0)}>Add 1 mL (fast)</CtrlBtn>
              <CtrlBtn
                disabled={!canTitrate}
                className="bg-teal text-[#052220] border-teal"
                onMouseDown={startTap}
                onMouseUp={stopTap}
                onMouseLeave={stopTap}
                onTouchStart={(e: TouchEvent<HTMLButtonElement>) => { e.preventDefault(); startTap(); }}
                onTouchEnd={(e: TouchEvent<HTMLButtonElement>) => { e.preventDefault(); stopTap(); }}
              >
                Hold to open tap
              </CtrlBtn>
              <CtrlBtn disabled={!canRecordFinal} className="bg-pink text-[#3a0f24] border-pink" onClick={handleRecordFinal}>
                Record final reading &amp; end trial
              </CtrlBtn>
            </div>

            <div className="w-full max-w-xl mt-5 space-y-1.5">
              {log.map((l, i) => (
                <div
                  key={i}
                  className={`text-xs px-3 py-2 rounded-md border border-line bg-panel2 text-white/60 flex gap-2 ${l.kind === 'warn' ? 'toast-warn' : l.kind === 'error' ? 'toast-error' : ''}`}
                >
                  <span className="text-white/30 font-mono flex-shrink-0">{l.time}</span>{l.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="border-l border-line p-[18px] overflow-y-auto max-h-[calc(100vh-61px)] flex flex-col">
          <div className="font-mono text-[11px] uppercase tracking-wider text-white/40 mb-2.5">Trials</div>
          <table className="w-full text-xs mb-4 font-mono">
            <thead>
              <tr className="text-white/40 text-[10.5px] uppercase">
                <th className="text-left pb-1">#</th><th className="text-right pb-1">Initial</th><th className="text-right pb-1">Final</th><th className="text-right pb-1">Titre</th>
              </tr>
            </thead>
            <tbody>
              {trials.length === 0 && (
                <tr><td colSpan={4} className="text-center text-white/30 py-3">No trials yet</td></tr>
              )}
              {trials.map((t) => (
                <tr key={t.index} className="border-t border-line">
                  <td className="py-1">{t.index}</td>
                  <td className="text-right py-1">{t.initialReading.toFixed(2)}</td>
                  <td className="text-right py-1">{t.finalReading.toFixed(2)}</td>
                  <td className="text-right py-1">{t.titre.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="font-mono text-[11px] uppercase tracking-wider text-white/40 mb-2.5">Observation Notebook</div>
          <NbField label="Initial appearance">
            <textarea className="nb" value={nb.initialObs} onChange={(e) => setNb((n) => ({ ...n, initialObs: e.target.value }))} placeholder="e.g. Colourless solution before titration." />
          </NbField>
          <NbField label="Colour change at endpoint">
            <textarea className="nb" value={nb.colorChange} onChange={(e) => setNb((n) => ({ ...n, colorChange: e.target.value }))} placeholder="Describe what you observed." />
          </NbField>
          <NbField label="Calculated concentration (mol/dm³)">
            <input className="nb font-mono" type="number" step="0.0001" value={nb.studentConcentration} onChange={(e) => setNb((n) => ({ ...n, studentConcentration: e.target.value }))} placeholder="e.g. 0.1020" />
          </NbField>
          <NbField label="Conclusion">
            <textarea className="nb" value={nb.conclusion} onChange={(e) => setNb((n) => ({ ...n, conclusion: e.target.value }))} placeholder="State your final result." />
          </NbField>

          <div className="mt-auto pt-4">
            <button
              disabled={trials.length < 1 || finishing}
              onClick={handleFinish}
              className="w-full bg-pink text-[#3a0f24] font-semibold rounded-lg py-3 disabled:opacity-40"
            >
              {finishing ? 'Scoring…' : 'Complete Experiment'}
            </button>
            {trials.length < 1 && <p className="text-[11.5px] text-white/30 mt-2">Record at least one trial to finish.</p>}
          </div>
        </div>
      </div>

      <style>{`
        .nb { width:100%; background:#182d31; border:1px solid #24393d; border-radius:7px; color:#fff; padding:8px 10px; font-size:13px; margin-bottom:14px; }
        textarea.nb { min-height:56px; resize:vertical; }
      `}</style>
    </div>
  );
}

function ToolBtn({ done, disabled, onClick, icon, label, sub }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || done}
      className={`w-full flex items-center gap-2.5 text-left bg-panel border border-line rounded-lg px-3 py-2.5 mb-2 text-[13px] font-medium transition hover:border-tealdim disabled:opacity-40 ${done ? 'border-[#7fd6a0] text-[#7fd6a0]' : ''}`}
    >
      <span className="w-5 text-center text-sm">{icon}</span>
      <span>
        {label}
        <span className="block text-[11px] text-white/40 font-normal mt-0.5">{sub}</span>
      </span>
    </button>
  );
}

function Check({ done, label }: { done: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-2 pb-1.5 border-b border-dashed border-line ${done ? 'text-white' : ''}`}>
      <span className={`w-3.5 h-3.5 rounded-full border ${done ? 'bg-teal border-teal' : 'border-line'}`} />
      {label}
    </li>
  );
}

function CtrlBtn({ children, className = '', ...props }: any) {
  return (
    <button
      {...props}
      className={`bg-panel2 border border-line text-white px-4 py-2.5 rounded-lg text-[13px] font-semibold hover:border-teal disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

function NbField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-white/50 mb-1.5">{label}</label>
      {children}
    </div>
  );
}
