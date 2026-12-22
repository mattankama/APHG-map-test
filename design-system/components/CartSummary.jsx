import React from 'react';
import { Button } from '../actions/Button.jsx';

export function CartSummary({ title = 'Subscription summary', items = [], totalLabel = 'Estimated monthly total', total, cta = 'Continue', onCheckout, style }) {
  return (
    <div style={{ background: 'var(--canvas)', color: 'var(--ink)', borderRadius: 'var(--radius-md)', padding: 'var(--space-xxl)', display: 'flex', flexDirection: 'column', ...style }}>
      <div style={{ font: 'var(--type-heading-sm)', marginBottom: 'var(--space-md)' }}>{title}</div>
      {items.map((it, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-md)', padding: 'var(--space-sm) 0', borderTop: i ? 'var(--divider-width) solid var(--divider)' : 'none' }}>
          <div>
            <div style={{ font: 'var(--type-body)' }}>{it.label}</div>
            {it.detail && <div style={{ font: 'var(--type-caption)' }}>{it.detail}</div>}
          </div>
          <div style={{ font: 'var(--type-body)', whiteSpace: 'nowrap' }}>{it.amount}</div>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--space-md) 0', borderTop: 'var(--divider-width) solid var(--divider)', font: 'var(--type-body-strong)' }}>
        <span>{totalLabel}</span><span>{total}</span>
      </div>
      <Button fullWidth onClick={onCheckout}>{cta}</Button>
    </div>
  );
}
