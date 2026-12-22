import React from 'react';
import { EyebrowRule } from './EyebrowRule.jsx';

export function HeroBand({ template = 'product', title, lead, actions, media, diagonal = false, tone = 'warm', size = 'xl', children, style }) {
  const serif = template === 'product';
  const titleFont = serif ? (size === 'md' ? 'var(--type-display-serif-md)' : size === 'lg' ? 'var(--type-display-serif-lg)' : 'var(--type-display-serif-xl)') : (size === 'md' ? 'var(--type-display-sans-md)' : 'var(--type-display-sans-lg)');
  const bg = tone === 'tint' ? 'var(--canvas-tint)' : tone === 'soft' ? 'var(--canvas-soft)' : 'var(--canvas-warm)';
  return (
    <section style={{ background: bg, color: 'var(--ink)', padding: diagonal ? '48px 0 96px' : '48px 0', clipPath: diagonal ? 'polygon(0 0, 100% 0, 100% calc(100% - 48px), 0 100%)' : undefined, borderRadius: 0, ...style }}>
      <div style={{ maxWidth: 'var(--container-content)', margin: '0 auto', padding: '0 var(--space-gutter)', boxSizing: 'content-box', display: 'grid', gridTemplateColumns: media ? 'minmax(0,1fr) minmax(0,1fr)' : 'minmax(0,1fr)', gap: 'var(--grid-gap)', alignItems: 'center' }}>
        <div style={{ maxWidth: 760 }}>
          <h1 style={{ font: titleFont, letterSpacing: 0, margin: 0, textWrap: 'balance' }}>{title}</h1>
          {serif && <EyebrowRule style={{ margin: 'var(--space-lg) 0 var(--space-xxl)' }} />}
          {lead && <p style={{ font: 'var(--type-lead)', margin: serif ? '0 0 var(--space-xxl)' : 'var(--space-lg) 0 var(--space-xxl)', textWrap: 'pretty' }}>{lead}</p>}
          {actions && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>{actions}</div>}
          {children}
        </div>
        {media && <div>{media}</div>}
      </div>
    </section>
  );
}
