import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function InlineLink({ href = '#', inverse = false, arrow = false, onClick, children, style }) {
  const [hover, setHover] = React.useState(false);
  return (
    <a
      href={href} onClick={onClick} className="ml-focusable"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        color: inverse ? 'var(--on-primary)' : 'var(--link)', font: 'inherit', letterSpacing: 0,
        textDecoration: hover ? 'underline' : 'none', textUnderlineOffset: 3,
        display: arrow ? 'inline-flex' : 'inline', alignItems: 'center', gap: 6, ...style,
      }}
    >
      {children}
      {arrow && <Icon name="arrow-right" size={16} />}
    </a>
  );
}
