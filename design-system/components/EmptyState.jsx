import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function EmptyState({ icon, title, body, action, style }) {
  return (
    <div style={{ background: 'var(--canvas-soft)', color: 'var(--ink)', borderRadius: 'var(--radius-md)', padding: 'var(--space-section)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 'var(--space-md)', ...style }}>
      {icon && <Icon name={icon} size={36} />}
      {title && <div style={{ font: 'var(--type-heading-md)' }}>{title}</div>}
      {body && <p style={{ font: 'var(--type-body)', margin: 0, maxWidth: 420 }}>{body}</p>}
      {action && <div style={{ marginTop: 'var(--space-sm)' }}>{action}</div>}
    </div>
  );
}
