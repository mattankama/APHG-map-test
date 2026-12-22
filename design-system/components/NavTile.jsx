import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function NavTile({ label, icon, href = '#', active = false, onClick, style }) {
  const [h, setH] = React.useState(false);
  return (
    <a href={href} onClick={onClick} className="ml-focusable"
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid ' + (active ? 'var(--ink)' : h ? 'var(--field-border)' : 'var(--hairline)'), borderRadius: 'var(--radius-lg)', padding: 'var(--space-md)', font: 'var(--type-label-strong)', textDecoration: 'none', minHeight: 56, ...style }}>
      {icon && <Icon name={icon} size={20} />}
      <span style={{ flex: 1 }}>{label}</span>
      <Icon name="chevron-right" size={16} />
    </a>
  );
}
