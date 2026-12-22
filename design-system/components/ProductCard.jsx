import React from 'react';

export function ProductCard({ tone = 'white', media, title, body, link, children, onClick, style }) {
  return (
    <article onClick={onClick} style={{ background: tone === 'warm' ? 'var(--canvas-warm)' : 'var(--canvas)', color: 'var(--ink)', borderRadius: 'var(--radius-md)', padding: 'var(--space-xxl)', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', cursor: onClick ? 'pointer' : undefined, ...style }}>
      {media}
      {title && <h3 style={{ font: 'var(--type-heading-sm)', margin: 0, letterSpacing: 0 }}>{title}</h3>}
      {body && <p style={{ font: 'var(--type-body)', margin: 0, textWrap: 'pretty' }}>{body}</p>}
      {children}
      {link && <div style={{ marginTop: 'auto' }}>{link}</div>}
    </article>
  );
}
