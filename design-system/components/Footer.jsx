import React from 'react';
import { Icon } from '../media/Icon.jsx';

export function Footer({ links = ['About', 'Careers', 'Contact', 'Legal', 'Privacy', 'Cookie preferences', 'Accessibility', 'Sitemap'], social = ['linkedin', 'youtube', 'facebook', 'instagram'], copyright = '© 2026 Modern Light', style }) {
  return (
    <footer style={{ minHeight: 'var(--footer-height)', background: 'var(--canvas)', color: 'var(--ink)', font: 'var(--type-caption)', borderRadius: 0, ...style }}>
      <div style={{ maxWidth: 'var(--container-outer)', margin: '0 auto', padding: '20px var(--space-gutter)', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 'var(--space-xl)', rowGap: 4 }}>
          <span>{copyright}</span>
          {links.map((l) => {
            const item = typeof l === 'string' ? { label: l, href: '#' } : l;
            return <a key={item.label} href={item.href} className="ml-focusable" style={{ color: 'var(--ink)', textDecoration: 'none' }}>{item.label}</a>;
          })}
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-md)' }}>
          {social.map((s) => <a key={s} href="#" aria-label={s} className="ml-focusable" style={{ color: 'var(--ink)', display: 'inline-flex' }}><Icon name={s} size={20} /></a>)}
        </div>
      </div>
    </footer>
  );
}
