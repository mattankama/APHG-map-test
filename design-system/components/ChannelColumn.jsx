import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function ChannelColumn({ icon, title, body, link, divider = true, children, style }) {
  return (
    <div style={{ background: 'var(--canvas)', color: 'var(--ink)', padding: 'var(--space-xxl)', borderLeft: divider ? 'var(--divider-width) solid var(--divider)' : 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', borderRadius: 0, ...style }}>
      {icon && <Icon name={icon} size={36} />}
      {title && <h3 style={{ font: 'var(--type-heading-lg)', margin: 0, letterSpacing: 0 }}>{title}</h3>}
      {body && <p style={{ font: 'var(--type-body)', margin: 0 }}>{body}</p>}
      {children}
      {link}
    </div>
  );
}
