import React from 'react';

const LUCIDE = 'https://unpkg.com/lucide-static@0.454.0/icons/';

export function Icon({ name, size = 20, color = 'currentColor', label, style, ...rest }) {
  const url = 'url(' + LUCIDE + name + '.svg)';
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        display: 'inline-block', flex: 'none', width: size, height: size, background: color,
        WebkitMaskImage: url, maskImage: url, WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center',
        ...style,
      }}
      {...rest}
    />
  );
}
