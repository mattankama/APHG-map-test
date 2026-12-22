import React from 'react';

function Item({ item, active, dark, onSelect }) {
  const [h, setH] = React.useState(false);
  return (
    <button type="button" onClick={() => onSelect && onSelect(item.id)} className="ml-focusable"
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      aria-current={active ? 'page' : undefined}
      style={{ position: 'relative', height: '100%', padding: '0 var(--space-md)', border: 0, background: 'transparent', cursor: 'pointer', font: 'var(--type-body)', letterSpacing: 0, whiteSpace: 'nowrap', color: dark ? 'var(--on-primary)' : 'var(--ink)', opacity: active || h ? 1 : 0.86, textDecoration: h && !active ? 'underline' : 'none', textUnderlineOffset: 4 }}>
      {item.label}
      {active && <span style={{ position: 'absolute', left: 'var(--space-md)', bottom: 0, width: 'var(--subnav-bar-width)', height: 'var(--subnav-bar-height)', background: dark ? 'var(--accent-gold-soft)' : 'var(--ink)' }} />}
    </button>
  );
}

export function SubNav({ title, items = [], activeId, onSelect, tone = 'dark', sticky = false, action, style }) {
  const dark = tone === 'dark';
  return (
    <nav style={{ height: 'var(--subnav-height)', background: dark ? 'var(--ink-deep)' : 'var(--canvas)', color: dark ? 'var(--on-primary)' : 'var(--ink)', position: sticky ? 'sticky' : 'relative', top: 0, zIndex: 10, borderRadius: 0, ...style }}>
      <div style={{ height: '100%', maxWidth: 'var(--container-outer)', margin: '0 auto', padding: '0 var(--space-gutter)', display: 'flex', alignItems: 'center', gap: 'var(--space-xxl)' }}>
        {title && <div style={{ font: 'var(--type-body-strong)', whiteSpace: 'nowrap' }}>{title}</div>}
        <div style={{ height: '100%', display: 'flex', overflowX: 'auto', flex: 1, scrollbarWidth: 'none' }}>
          {items.map((it) => <Item key={it.id} item={it} active={it.id === activeId} dark={dark} onSelect={onSelect} />)}
        </div>
        {action}
      </div>
    </nav>
  );
}
