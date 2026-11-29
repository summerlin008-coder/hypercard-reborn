import React from 'react';
import type { Card } from '../types';
import { extractCardLinks } from '../engine/hypertalk';

interface StoryboardModalProps {
  cards: Card[];
  currentCardIndex: number;
  onSelectCard: (index: number) => void;
  onClose: () => void;
}

export const StoryboardModal: React.FC<StoryboardModalProps> = ({
  cards,
  currentCardIndex,
  onSelectCard,
  onClose,
}) => {
  const edges = extractCardLinks(cards);
  const cols = Math.min(4, Math.max(1, cards.length));
  const nodeW = 132;
  const nodeH = 42;
  const gapX = 36;
  const gapY = 44;
  const padX = 24;
  const padY = 24;
  const rows = Math.ceil(cards.length / cols);
  const svgW = padX * 2 + cols * nodeW + (cols - 1) * gapX;
  const svgH = padY * 2 + rows * nodeH + Math.max(0, rows - 1) * gapY;

  const getNodeCenter = (idx: number) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + col * (nodeW + gapX);
    const y = padY + row * (nodeH + gapY);
    return { x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 };
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window storyboard-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-titlebar">
          <span>Storyboard Card Map ({cards.length} cards)</span>
          <button type="button" className="hc-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="storyboard-graph-wrap">
          <div className="storyboard-graph-title">
            Navigation Link Graph ({edges.length} link{edges.length === 1 ? '' : 's'})
          </div>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="storyboard-svg"
            role="img"
            aria-label="Card navigation link graph"
          >
            <defs>
              <marker
                id="sb-arrow"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" className="sb-arrowhead" />
              </marker>
            </defs>

            {edges.map((edge, i) => {
              const from = getNodeCenter(edge.fromIndex);
              const to = getNodeCenter(edge.toIndex);
              const dx = to.cx - from.cx;
              const dy = to.cy - from.cy;
              const curveOffset = edge.fromIndex === edge.toIndex ? 24 : (i % 2 === 0 ? -14 : 14);
              const mx = (from.cx + to.cx) / 2;
              const my = (from.cy + to.cy) / 2 + (Math.abs(dx) > Math.abs(dy) ? curveOffset : 0);
              const d = `M ${from.cx} ${from.cy} Q ${mx} ${my} ${to.cx} ${to.cy}`;
              return (
                <g key={`${edge.fromIndex}-${edge.toIndex}-${i}`}>
                  <path d={d} className="sb-edge-path" markerEnd="url(#sb-arrow)" />
                </g>
              );
            })}

            {cards.map((card, idx) => {
              const { x, y } = getNodeCenter(idx);
              const isCurrent = idx === currentCardIndex;
              return (
                <g
                  key={card.id}
                  className={`sb-node ${isCurrent ? 'active' : ''}`}
                  onClick={() => {
                    onSelectCard(idx);
                    onClose();
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect x={x} y={y} width={nodeW} height={nodeH} rx={4} className="sb-node-rect" />
                  <text x={x + nodeW / 2} y={y + 18} textAnchor="middle" className="sb-node-title">
                    {idx + 1}. {card.name.slice(0, 14)}
                  </text>
                  <text x={x + nodeW / 2} y={y + 32} textAnchor="middle" className="sb-node-sub">
                    {card.buttons.length + card.fields.length} obj{card.buttons.length + card.fields.length === 1 ? '' : 's'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="storyboard-grid">
          {cards.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              className={`storyboard-card ${idx === currentCardIndex ? 'active' : ''}`}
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
                  {idx + 1}. {card.name}
                </strong>
                <span>{card.buttons.length + card.fields.length} objects</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
