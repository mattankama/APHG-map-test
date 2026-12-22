Renders a Lucide outline icon tinted to currentColor — use for every glyph (search, menu, utility, channel icons).

~~~jsx
<Icon name="search" size={20} />
<Icon name="phone" size={32} color="var(--ink)" label="Phone" />
~~~

- Icons are Lucide (CDN, pinned 0.454.0) drawn via CSS mask so they inherit text colour.
- Keep icons outline-only; never filled, never coloured except ink / on-primary / error.
