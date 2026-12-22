import React from 'react';
import { TextInput } from '../forms/TextInput.jsx';
import { Button } from '../actions/Button.jsx';
import { InlineLink } from '../actions/InlineLink.jsx';

export function AuthCard({ title = 'Sign in', subtitle, submitLabel = 'Sign in', error, onSubmit, footer, style }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit && onSubmit({ email: e.target.email.value, password: e.target.password.value }); }}
      style={{ background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid var(--hairline)', borderRadius: 'var(--radius-md)', padding: 'var(--space-xxl)', width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)', ...style }}>
      <div>
        <h2 style={{ font: 'var(--type-display-serif-md)', margin: 0 }}>{title}</h2>
        {subtitle && <p style={{ font: 'var(--type-body)', margin: '12px 0 0' }}>{subtitle}</p>}
      </div>
      <TextInput name="email" type="email" label="Email" placeholder="name@company.com" />
      <TextInput name="password" type="password" label="Password" error={error} />
      <Button type="submit" fullWidth touch>{submitLabel}</Button>
      <div style={{ font: 'var(--type-body)' }}>{footer || <InlineLink href="#">Forgot your password?</InlineLink>}</div>
    </form>
  );
}
