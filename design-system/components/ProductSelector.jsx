import React from 'react';

export function ProductSelector({ title = "What's included", items = [], selectedId, onSelect, style }) {
  return (
    <div style={{ background: 'var(--canvas-soft)', color: 'var(--ink)', borderRadius: 'var(--radius-md)', padding: 'var(--space-xxl)', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', ...style }}>
      <div style={{ font: 'var(--type-heading-sm)', marginBottom: 6 }}>{title}</div>
      {items.map((it) => {
        const sel = it.id === selectedId;
        return (
          <button key={it.id} type="button" onClick={() => onSelect && onSelect(it.id)} className="ml-focusable"
            style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', gap: 'var(--space-md)', background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid ' + (sel ? 'var(--ink)' : 'var(--hairline)'), borderRadius: 'var(--radius-lg)', padding: 'var(--space-md)', cursor: 'pointer', font: 'var(--type-label-strong)' }}>
            <span>{it.label}</span>
            {it.detail && <span style={{ font: 'var(--type-body)', color: 'var(--ink)' }}>{it.detail}</span>}
          </button>
        );
      })}
    </div>
  );
}
