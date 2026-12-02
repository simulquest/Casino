import React from 'react';
import { Award, Compass, Info, Settings, Shirt } from 'lucide-react';

export type NavigableMobilePanel = 'info' | 'passport' | 'map' | 'wardrobe' | 'options';

interface MobilePanelNavProps {
  active: NavigableMobilePanel;
  claimableCount?: number;
  dailyReady?: boolean;
  onSelect: (panel: NavigableMobilePanel) => void;
}

const ITEMS: Array<{
  id: NavigableMobilePanel;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'info', label: 'Infos', Icon: Info },
  { id: 'passport', label: 'Défis', Icon: Award },
  { id: 'map', label: 'Carte', Icon: Compass },
  { id: 'wardrobe', label: 'Tenues', Icon: Shirt },
  { id: 'options', label: 'Options', Icon: Settings },
];

export const MobilePanelNav: React.FC<MobilePanelNavProps> = ({
  active,
  claimableCount = 0,
  dailyReady = false,
  onSelect,
}) => {
  return (
    <nav
      aria-label="Navigation des panneaux"
      data-testid="mobile-panel-nav"
      className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#140409] border border-amber-400/25 mb-3 md:hidden"
    >
      {ITEMS.map(({ id, label, Icon }) => {
        const isCurrent = active === id;
        const showBadge = id === 'passport' && (claimableCount > 0 || dailyReady);
        return (
          <button
            key={id}
            type="button"
            data-testid={`panel-tab-${id}`}
            onClick={() => onSelect(id)}
            className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition-colors cursor-pointer ${
              isCurrent
                ? 'bg-amber-400 text-[#24060d]'
                : 'text-amber-200/80 hover:bg-amber-400/10'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{label}</span>
            {showBadge && (
              <span className="absolute top-1 right-1.5 w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </button>
        );
      })}
    </nav>
  );
};
