import { BookMarked, Car, Ear, MessagesSquare, type LucideIcon } from 'lucide-react';

export type ActiveTab = 'trips' | 'roleplay' | 'nativeEar' | 'review';

const TABS: { id: ActiveTab; label: string; icon: LucideIcon }[] = [
  { id: 'trips', label: 'Viajes', icon: Car },
  { id: 'roleplay', label: 'Simulador', icon: MessagesSquare },
  { id: 'nativeEar', label: 'Oído Nativo', icon: Ear },
  { id: 'review', label: 'Repaso', icon: BookMarked },
];

export function BottomNav({ active, onChange }: { active: ActiveTab; onChange: (tab: ActiveTab) => void }) {
  return (
    <nav
      aria-label="Secciones"
      className="fixed bottom-0 inset-x-0 z-30 safe-bottom"
      style={{ backgroundColor: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)' }}
    >
      <ul className="grid grid-cols-4 max-w-xl mx-auto">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onChange(id)}
                className="w-full flex flex-col items-center gap-0.5 py-2 min-h-[56px] text-xs font-semibold"
                style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}
              >
                <Icon size={24} aria-hidden />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
