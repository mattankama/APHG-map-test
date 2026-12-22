import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function SidebarRow({ label, icon, active = false, count, onClick, style }) {
  const [h, setH] = React.useState(false);
  return (
    <button type="button" onClick={onClick} className="ml-focusable" aria-current={active ? 'page' : undefined}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', padding: 'var(--space-sm) var(--space-md)', border: 0, borderRadius: 'var(--radius-md)', cursor: 'pointer', textAlign: 'left', font: 'var(--type-body)', letterSpacing: 0, background: active ? 'var(--primary)' : h ? 'var(--ink-wash-8)' : 'var(--canvas)', color: active ? 'var(--on-primary)' : 'var(--ink)', ...style }}>
      {icon && <Icon name={icon} size={18} />}
      <span style={{ flex: 1 }}>{label}</span>
      {count != null && <span style={{ font: 'var(--type-caption)' }}>{count}</span>}
    </button>
  );
}
