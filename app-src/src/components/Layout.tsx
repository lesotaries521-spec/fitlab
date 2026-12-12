import { useEffect, useState, type ReactNode } from 'react';
import { Activity, Dumbbell, NotebookPen, ChartLine, Images, ChevronUp } from 'lucide-react';
import { activeWorkout, useData } from '../lib/store';
import { fmtClock } from '../lib/utils';
import { cx } from './ui';

const TABS = [
  { to: '/', label: "Aujourd'hui", icon: Activity, match: ['', 'settings'] },
  { to: '/train', label: 'Entraînement', icon: Dumbbell, match: ['train', 'template', 'exercises'] },
  { to: '/journal', label: 'Journal', icon: NotebookPen, match: ['journal'] },
  { to: '/progress', label: 'Progrès', icon: ChartLine, match: ['progress', 'exercise'] },
  { to: '/photos', label: 'Photos', icon: Images, match: ['photos', 'photo', 'compare'] },
];

function WorkoutBar() {
  const d = useData();
  const w = activeWorkout(d);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!w) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [w]);
  if (!w) return null;
  return (
    <a href="#/workout" className="press mx-3 mb-2 flex items-center gap-3 rounded-[14px] bg-surface px-4 py-2.5 shadow-[0_6px_24px_rgba(0,0,0,.08)]">
      <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" /></span>
      <span className="min-w-0 flex-1 truncate t-sub font-semibold">{w.name}</span>
      <span className="t-sub tabular text-label-2">{fmtClock((now - w.start) / 1000)}</span>
      <ChevronUp size={18} className="text-label-3" />
    </a>
  );
}

export function Layout({ section, children }: { section: string; children: ReactNode }) {
  return (
    <div className="min-h-full">
      <main>{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40">
        <div className="mx-auto max-w-2xl"><WorkoutBar /></div>
        <div className="material hairline-top pb-[env(safe-area-inset-bottom)]" style={{ boxShadow: 'inset 0 0.5px 0 var(--separator)' }}>
          <div className="mx-auto flex max-w-2xl justify-around px-1 pt-1.5 pb-1">
            {TABS.map(t => {
              const active = t.match.includes(section);
              return (
                <a key={t.to} href={`#${t.to}`} className={cx('flex w-[72px] flex-col items-center gap-0.5 pt-0.5 transition-colors', active ? 'text-accent' : 'text-label-3')}>
                  <t.icon size={24} strokeWidth={active ? 2.3 : 1.9} />
                  <span className="text-[10px] font-medium tracking-tight">{t.label}</span>
                </a>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
