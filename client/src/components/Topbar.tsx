import { Link } from 'react-router-dom';
import { useAuth } from '../store/auth';

export default function Topbar({ label }: { label?: string }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex items-center justify-between px-7 py-4 border-b border-line bg-bg/70 backdrop-blur sticky top-0 z-20">
      <Link to="/" className="flex items-center gap-2.5">
        <div className="w-[30px] h-[30px] rounded-lg bg-gradient-to-br from-teal to-tealdim flex items-center justify-center font-display font-bold text-[#06201d] text-[15px]">
          Ti
        </div>
        <div>
          <h1 className="font-display font-semibold text-[17px] leading-none">Titrate</h1>
          <span className="text-[12px] text-white/40">Virtual Chemistry Lab</span>
        </div>
      </Link>
      <div className="flex items-center gap-3">
        {label && <span className="px-3 py-1.5 rounded-full border border-line text-[12px] font-mono text-white/60">{label}</span>}
        {user && (
          <>
            <span className="text-[13px] text-white/50 font-mono">{user.name} · {user.role}</span>
            <button onClick={logout} className="text-[13px] text-white/60 hover:text-white border border-line rounded-lg px-3 py-1.5">
              Log out
            </button>
          </>
        )}
      </div>
    </div>
  );
}
