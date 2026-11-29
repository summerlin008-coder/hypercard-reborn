import React from 'react';
import { Card, Stack } from '../types';

interface StoryboardModalProps {
  stack: Stack;
  onSelectCard: (index: number) => void;
  onClose: () => void;
}

function getOutgoingLinks(card: Card): string[] {
  const links: string[] = [];
  for (const btn of card.buttons) {
    const matches = btn.script.matchAll(/go\s+to\s+card\s+["']?([^"'\n]+)["']?/gi);
    for (const m of matches) {
      if (m[1]) links.push(m[1].trim());
    }
    if (/go\s+next/i.test(btn.script)) links.push('next');
    if (/go\s+prev/i.test(btn.script)) links.push('prev');
  }
  return Array.from(new Set(links));
}

export const StoryboardModal: React.FC<StoryboardModalProps> = ({
  stack,
  onSelectCard,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="mac-modal storyboard-modal" onClick={(e) => e.stopPropagation()}>
        <div className="mac-modal-title">
          <span>Storyboard Card Map — {stack.name}</span>
          <button type="button" className="mac-close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="storyboard-grid">
          {stack.cards.map((card, idx) => {
            const isCurrent = idx === stack.currentCardIndex;
            const links = getOutgoingLinks(card);
            return (
              <button
                key={card.id}
                type="button"
                className={`storyboard-card ${isCurrent ? 'current' : ''}`}
                onClick={() => {
                  onSelectCard(idx);
                  onClose();
                }}
              >
                <div className="storyboard-thumb">
                  {card.bitmap ? (
                    <img src={card.bitmap} alt={card.name} />
                  ) : (
                    <div className="storyboard-empty">512×342</div>
                  )}
                </div>
                <div className="storyboard-meta">
                  <strong>
                    #{idx + 1} {card.name}
                  </strong>
                  <span>
                    {card.buttons.length} btn · {card.fields.length} fld
                  </span>
                </div>
                {links.length > 0 && (
                  <div className="storyboard-links">
                    {links.map((link) => (
                      <span key={link} className="storyboard-badge">
                        → {link}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
