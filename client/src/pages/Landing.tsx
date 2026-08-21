import { Link } from 'react-router-dom';
import { useAuth } from '../store/auth';
import Topbar from '../components/Topbar';

export default function Landing() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <div className="flex-1 flex flex-col items-center text-center px-6 pt-24 pb-16">
        <div className="font-mono text-[12px] tracking-[0.14em] uppercase text-teal mb-4">
          Experiment 01 — Volumetric Analysis
        </div>
        <h1 className="font-display text-[clamp(34px,5vw,56px)] leading-[1.05] max-w-3xl">
          Determine an unknown acid's <span className="text-pink">concentration</span>, drop by drop.
        </h1>
        <p className="text-white/60 max-w-xl mt-5 mb-9 leading-relaxed">
          Fill the burette, measure your analyte, add the indicator, and titrate to the endpoint
          yourself. Every reading and every score comes from what you actually do.
        </p>
        <div className="flex gap-3.5">
          <Link
            to={user ? '/dashboard' : '/register'}
            className="bg-teal text-[#052220] font-semibold rounded-lg px-6 py-3.5 hover:bg-[#6fe3d1] transition"
          >
            {user ? 'Go to dashboard' : 'Create free account'}
          </Link>
          {!user && (
            <Link to="/login" className="border border-line rounded-lg px-6 py-3.5 font-semibold hover:border-tealdim transition">
              Log in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
