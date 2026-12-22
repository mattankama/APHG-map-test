import React from 'react';
import { Button } from '../actions/Button.jsx';
import { Icon } from '../media/Icon.jsx';

export function PricingTier({ name, price, period, description, features = [], cta = 'Choose plan', onSelect, featured = false, style }) {
  return (
    <div style={{ background: featured ? 'var(--primary)' : 'var(--canvas)', color: featured ? 'var(--on-primary)' : 'var(--ink)', border: '1px solid ' + (featured ? 'var(--primary)' : 'var(--hairline)'), borderRadius: 'var(--radius-md)', padding: 'var(--space-xxl)', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', ...style }}>
      <div style={{ font: 'var(--type-heading-sm)' }}>{name}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span style={{ font: 'var(--type-display-serif-md)' }}>{price}</span>
        {period && <span style={{ font: 'var(--type-caption)' }}>{period}</span>}
      </div>
      {description && <p style={{ font: 'var(--type-body)', margin: 0 }}>{description}</p>}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {features.map((f) => <li key={f} style={{ display: 'flex', gap: 10, font: 'var(--type-body)' }}><Icon name="check" size={18} style={{ marginTop: 2 }} />{f}</li>)}
      </ul>
      <div style={{ marginTop: 'auto', paddingTop: 'var(--space-sm)' }}>
        <Button fullWidth variant={featured ? 'primary-inverse' : 'secondary'} onClick={onSelect}>{cta}</Button>
      </div>
    </div>
  );
}
