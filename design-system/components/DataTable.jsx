import React from 'react';

export function DataTable({ columns = [], rows = [], onRowClick, style }) {
  const cell = { padding: 'var(--space-sm) var(--space-md)', borderTop: '1px solid var(--hairline)', textAlign: 'left' };
  return (
    <div style={{ border: '1px solid var(--hairline)', borderRadius: 'var(--radius-md)', overflow: 'auto', background: 'var(--canvas)', ...style }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', color: 'var(--ink)' }}>
        <thead>
          <tr style={{ background: 'var(--canvas-tint)' }}>
            {columns.map((c) => <th key={c.key} style={{ padding: 'var(--space-sm) var(--space-md)', font: 'var(--type-caption)', fontWeight: 600, textAlign: c.align || 'left', whiteSpace: 'nowrap' }}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || i} onClick={onRowClick ? () => onRowClick(r) : undefined} style={{ cursor: onRowClick ? 'pointer' : undefined }}>
              {columns.map((c) => <td key={c.key} style={{ ...cell, font: 'var(--type-body)', textAlign: c.align || 'left' }}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
