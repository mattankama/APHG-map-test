import React from 'react';

export function Wordmark({ children = 'Modern Light', href, size = 24, style }) {
  const s = { font: '800 ' + size + 'px/1.2 var(--font-sans)', color: 'var(--brand-mark)', letterSpacing: 0, textDecoration: 'none', whiteSpace: 'nowrap', ...style };
  return href ? <a href={href} className="ml-focusable" style={s}>{children}</a> : <span style={s}>{children}</span>;
}
