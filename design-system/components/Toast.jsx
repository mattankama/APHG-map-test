import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function Toast({ message, tone = 'default', action, onClose, style }) {
  const err = tone === 'error';
  return (
    <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid ' + (err ? 'var(--error)' : 'var(--hairline)'), borderRadius: 'var(--radius-md)', padding: 'var(--space-sm) var(--space-xl)', font: 'var(--type-body)', maxWidth: 480, ...style }}>
      <Icon name={err ? 'circle-alert' : 'circle-check'} size={20} color={err ? 'var(--error)' : 'var(--ink)'} />
      <span style={{ flex: 1 }}>{message}</span>
      {action}
      {onClose && <button type="button" aria-label="Dismiss" onClick={onClose} className="ml-focusable" style={{ border: 0, background: 'transparent', padding: 2, cursor: 'pointer', color: 'var(--ink)', display: 'inline-flex' }}><Icon name="x" size={16} /></button>}
    </div>
  );
}
