import React from 'react';
import { MessageCircle, X } from 'lucide-react';
import { NpcAgentState } from '../game/npcLogic';
import { getNpcDialogue } from '../game/progression';

interface NpcDialogueCardProps {
  npc: NpcAgentState;
  lineIndex: number;
  tipGranted: number | null;
  onNextLine: () => void;
  onClose: () => void;
}

export const NpcDialogueCard: React.FC<NpcDialogueCardProps> = ({
  npc,
  lineIndex,
  tipGranted,
  onNextLine,
  onClose,
}) => {
  const entry = getNpcDialogue(npc.id);
  const text = entry.lines[lineIndex % entry.lines.length];

  return (
    <div
      data-testid="npc-dialogue-card"
      role="dialog"
      aria-label={`Discussion avec ${npc.name}`}
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,520px)] rounded-2xl p-4 sm:p-5 pointer-events-auto"
      style={{
        background: 'rgba(24, 6, 12, 0.96)',
        border: '2px solid rgba(245, 196, 81, 0.72)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.85)',
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/50 flex items-center justify-center text-amber-300 shrink-0">
            <MessageCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-amber-300 leading-tight">{npc.name}</h3>
            <span className="block text-[11px] text-rose-200/75 font-semibold">{entry.role}</span>
          </div>
        </div>

        <button
          type="button"
          aria-label="Fermer le dialogue"
          onClick={onClose}
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/30 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs sm:text-sm text-amber-50/95 leading-relaxed mb-3">« {text} »</p>

      <div className="flex items-center justify-between gap-2">
        {tipGranted ? (
          <span className="text-xs font-extrabold text-emerald-300">
            Pourboire porte-bonheur : +{tipGranted} bonbons !
          </span>
        ) : (
          <span className="text-[11px] text-amber-200/65">Appuyez sur Échap ou Fermer</span>
        )}

        <div className="flex items-center gap-2">
          {entry.lines.length > 1 && (
            <button
              type="button"
              onClick={onNextLine}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#3e0b1a] text-amber-200 hover:bg-[#551125] border border-amber-400/35 cursor-pointer"
            >
              Autre conseil
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer"
          >
            Continuer
          </button>
        </div>
      </div>
    </div>
  );
};
