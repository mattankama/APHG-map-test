import React from 'react';

export function ContentCard({ title, body, action, media, mediaSide = 'right', children, style }) {
  const text = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', minWidth: 0 }}>
      {title && <h3 style={{ font: 'var(--type-heading-card)', margin: 0, letterSpacing: 0 }}>{title}</h3>}
      {body && <p style={{ font: 'var(--type-body-loose)', margin: 0, textWrap: 'pretty' }}>{body}</p>}
      {children}
      {action && <div style={{ display: 'flex', gap: 'var(--space-sm)', marginTop: 'var(--space-sm)' }}>{action}</div>}
    </div>
  );
  return (
    <article style={{ background: 'var(--canvas)', color: 'var(--ink)', borderRadius: 'var(--radius-xl)', padding: 'var(--space-xxxl)', display: 'grid', gridTemplateColumns: media ? 'minmax(0,1fr) minmax(0,1fr)' : 'minmax(0,1fr)', gap: 'var(--space-xxxl)', alignItems: 'center', ...style }}>
      {media && mediaSide === 'left' && media}
      {text}
      {media && mediaSide !== 'left' && media}
    </article>
  );
}
