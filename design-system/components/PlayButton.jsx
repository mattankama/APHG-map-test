import React from 'react';
import { Icon } from './Icon.jsx';

export function PlayButton({ label = 'Play video', onClick, style }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      type="button" aria-label={label} onClick={onClick} className="ml-focusable"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        width: 40, height: 40, borderRadius: 'var(--radius-full)', border: 0, padding: 0, cursor: 'pointer',
        background: hover ? 'var(--primary-pressed)' : 'var(--ink)', color: 'var(--on-primary)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        transition: 'background-color var(--duration-fast) var(--ease-standard)', ...style,
      }}
    >
      <Icon name="play" size={18} style={{ marginLeft: 2 }} />
    </button>
  );
}
