import React from 'react';
import { Icon } from '../media/Icon.jsx';

const VARIANTS = {
  primary: { rest: { background: 'var(--primary)', color: 'var(--on-primary)', borderColor: 'var(--primary)' }, hover: { background: 'var(--primary-pressed)', borderColor: 'var(--primary-pressed)' } },
  secondary: { rest: { background: 'transparent', color: 'var(--ink)', borderColor: 'var(--ink)' }, hover: { background: 'var(--ink-wash-8)' } },
  tertiary: { rest: { background: 'var(--ink-wash-8)', color: 'var(--ink)', borderColor: 'transparent' }, hover: { background: 'var(--ink-wash-14)' } },
  'primary-inverse': { rest: { background: 'var(--canvas)', color: 'var(--ink)', borderColor: 'var(--canvas)' }, hover: { background: 'var(--canvas-warm)', borderColor: 'var(--canvas-warm)' } },
  'secondary-inverse': { rest: { background: 'transparent', color: 'var(--on-primary)', borderColor: 'var(--on-primary)' }, hover: { background: 'var(--white-wash-12)' } },
};

export function Button({ variant = 'primary', href, disabled = false, touch = false, iconLeft, iconRight, fullWidth = false, type = 'button', onClick, children, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const v = VARIANTS[variant] || VARIANTS.primary;
  const s = {
    display: fullWidth ? 'flex' : 'inline-flex', width: fullWidth ? '100%' : undefined,
    alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: touch ? 'var(--button-padding-touch)' : 'var(--button-padding)',
    borderRadius: 'var(--radius-xs)', border: '1px solid transparent',
    font: 'var(--type-label)', letterSpacing: 0, whiteSpace: 'nowrap', textDecoration: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'background-color var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard)',
    ...v.rest, ...(hover && !disabled ? v.hover : null),
    ...(disabled ? { background: 'var(--canvas-soft)', color: 'var(--disabled-ink)', borderColor: 'var(--hairline)' } : null),
    ...style,
  };
  const inner = (
    <>
      {iconLeft && <Icon name={iconLeft} size={16} />}
      {children}
      {iconRight && <Icon name={iconRight} size={16} />}
    </>
  );
  const common = { className: 'ml-focusable', style: s, onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false), ...rest };
  if (href && !disabled) return <a href={href} onClick={onClick} {...common}>{inner}</a>;
  return <button type={type} disabled={disabled} onClick={onClick} {...common}>{inner}</button>;
}
