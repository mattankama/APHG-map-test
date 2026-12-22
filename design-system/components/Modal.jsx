import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function Modal({ open = true, title, children, actions, onClose, width = 480, inline = false, style }) {
  if (!open) return null;
  const card = (
    <div role="dialog" aria-modal={inline ? undefined : true} aria-label={typeof title === 'string' ? title : undefined}
      style={{ background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid var(--hairline)', borderRadius: 'var(--radius-md)', padding: 'var(--space-xxl)', width: '100%', maxWidth: width, display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', boxShadow: 'none', ...style }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-md)' }}>
        <h2 style={{ font: 'var(--type-heading-md)', margin: 0 }}>{title}</h2>
        {onClose && <button type="button" aria-label="Close" onClick={onClose} className="ml-focusable" style={{ border: 0, background: 'transparent', padding: 2, cursor: 'pointer', color: 'var(--ink)', display: 'inline-flex' }}><Icon name="x" size={20} /></button>}
      </div>
      <div style={{ font: 'var(--type-body)' }}>{children}</div>
      {actions && <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-sm)', marginTop: 'var(--space-sm)' }}>{actions}</div>}
    </div>
  );
  if (inline) return card;
  return (
    <div onClick={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}
      style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-xxl)', zIndex: 100 }}>
      {card}
    </div>
  );
}
