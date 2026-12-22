import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function TextInput({ label, icon, placeholder, value, defaultValue, onChange, type = 'text', error, hint, disabled = false, id, name, style, inputStyle }) {
  const [focus, setFocus] = React.useState(false);
  const autoId = React.useId ? React.useId() : undefined;
  const fid = id || autoId;
  const border = error ? 'var(--error)' : focus ? 'var(--focus)' : 'var(--field-border)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, ...style }}>
      {label && <label htmlFor={fid} style={{ font: 'var(--type-label-strong)', color: 'var(--ink)' }}>{label}</label>}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {icon && <Icon name={icon} size={20} color="var(--ink)" style={{ position: 'absolute', left: 16, pointerEvents: 'none' }} />}
        <input
          id={fid} name={name} type={type} placeholder={placeholder} value={value} defaultValue={defaultValue} onChange={onChange} disabled={disabled}
          aria-invalid={error ? true : undefined}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={{
            width: '100%', padding: 'var(--input-padding)', paddingLeft: icon ? 'var(--input-icon-inset)' : 18,
            font: 'var(--type-body)', letterSpacing: 0, color: disabled ? 'var(--disabled-ink)' : 'var(--ink)',
            background: disabled ? 'var(--canvas-soft)' : 'var(--canvas)',
            border: '1px solid ' + border, borderRadius: 'var(--radius-sm)', outline: 'none',
            boxShadow: focus ? '0 0 0 1px ' + border : 'none',
            ...inputStyle,
          }}
        />
      </div>
      {(error || hint) && <div style={{ font: 'var(--type-caption)', color: error ? 'var(--error)' : 'var(--ink)' }}>{error || hint}</div>}
    </div>
  );
}
