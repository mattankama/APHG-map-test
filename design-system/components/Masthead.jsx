import React from 'react';
import { Wordmark } from './Wordmark.jsx';
import { Icon } from '../media/Icon.jsx';
import { TextInput } from '../forms/TextInput.jsx';

function IconBtn({ icon, label, onClick }) {
  const [h, setH] = React.useState(false);
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="ml-focusable"
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ width: 40, height: 40, border: 0, borderRadius: 'var(--radius-xs)', background: h ? 'var(--ink-wash-8)' : 'transparent', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
      <Icon name={icon} size={24} />
    </button>
  );
}

export function Masthead({ brand = 'Modern Light', brandHref = '#', onMenu, search = true, searchPlaceholder = 'Search', onSearch, actions = [{ icon: 'user', label: 'Account' }, { icon: 'globe', label: 'Country' }, { icon: 'message-circle', label: 'Contact' }], style }) {
  return (
    <header style={{ height: 'var(--masthead-height)', background: 'var(--canvas)', color: 'var(--ink)', borderRadius: 0, ...style }}>
      <div style={{ height: '100%', maxWidth: 'var(--container-outer)', margin: '0 auto', padding: '0 var(--space-gutter)', display: 'flex', alignItems: 'center', gap: 'var(--space-xxl)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
          <IconBtn icon="menu" label="Menu" onClick={onMenu} />
          <Wordmark href={brandHref}>{brand}</Wordmark>
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          {search && (
            <form onSubmit={(e) => { e.preventDefault(); onSearch && onSearch(e.target.q.value); }} style={{ width: '100%', maxWidth: 560 }}>
              <TextInput name="q" icon="search" placeholder={searchPlaceholder} />
            </form>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {actions.map((a) => <IconBtn key={a.label} {...a} />)}
        </div>
      </div>
    </header>
  );
}
