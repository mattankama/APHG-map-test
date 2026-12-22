import React from 'react';

export function EyebrowRule({ style }) {
  return <div aria-hidden="true" style={{ width: 'var(--eyebrow-rule-width)', height: 'var(--eyebrow-rule-height)', background: 'var(--accent-gold)', borderRadius: 0, ...style }} />;
}
