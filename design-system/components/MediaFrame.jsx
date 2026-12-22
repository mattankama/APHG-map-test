import React from 'react';
import { PlayButton } from './PlayButton.jsx';

export function MediaFrame({ src, alt = '', ratio = '16 / 9', radius = 'md', video = false, onPlay, placeholder = 'Image', children, style }) {
  const r = radius === 'none' ? 0 : 'var(--radius-' + radius + ')';
  return (
    <div style={{ position: 'relative', background: 'var(--canvas)', borderRadius: r, overflow: 'hidden', aspectRatio: ratio, width: '100%', ...style }}>
      {src ? (
        <img src={src} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : children ? children : (
        <div style={{ position: 'absolute', inset: 0, background: 'var(--canvas-tint)', border: '1px solid var(--hairline)', borderRadius: r, display: 'flex', alignItems: 'center', justifyContent: 'center', font: 'var(--type-caption)', color: 'var(--disabled-ink)' }}>
          {placeholder}
        </div>
      )}
      {video && (
        <div style={{ position: 'absolute', left: 16, bottom: 16 }}>
          <PlayButton onClick={onPlay} />
        </div>
      )}
    </div>
  );
}
