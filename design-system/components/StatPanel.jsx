import React from 'react';

export function StatPanel({ items = [], style }) {
  return (
    <div style={{ background: 'var(--canvas-warm)', color: 'var(--ink)', borderRadius: 'var(--radius-xl)', padding: 'var(--space-xl)', font: 'var(--type-body-loose)', ...style }}>
      <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((it, i) => {
          const o = typeof it === 'string' ? { text: it } : it;
          return <li key={i}>{o.figure && <strong style={{ fontWeight: 700 }}>{o.figure} </strong>}{o.text}</li>;
        })}
      </ul>
    </div>
  );
}
