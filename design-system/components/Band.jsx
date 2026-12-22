import React from 'react';

const TONES = {
  white: ['var(--canvas)', 'var(--ink)'], soft: ['var(--canvas-soft)', 'var(--ink)'], tint: ['var(--canvas-tint)', 'var(--ink)'],
  warm: ['var(--canvas-warm)', 'var(--ink)'], teal: ['var(--band-teal)', 'var(--ink)'], forest: ['var(--band-forest)', 'var(--on-primary)'],
  deep: ['var(--ink-deep)', 'var(--on-primary)'],
};

export function Band({ tone = 'white', padding = 'var(--space-section) 0', container = 'content', as = 'section', children, style, innerStyle, ...rest }) {
  const [bg, fg] = TONES[tone] || TONES.white;
  const Tag = as;
  const max = container === 'none' ? 'none' : container === 'outer' ? 'var(--container-outer)' : 'var(--container-content)';
  return (
    <Tag style={{ background: bg, color: fg, padding, borderRadius: 0, ...style }} {...rest}>
      <div style={{ maxWidth: max, margin: '0 auto', padding: container === 'none' ? 0 : '0 var(--space-gutter)', boxSizing: 'content-box', ...innerStyle }}>{children}</div>
    </Tag>
  );
}
