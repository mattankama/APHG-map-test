The sticky 64px product sub-navigation strip under the masthead; scrolls horizontally instead of wrapping.

~~~jsx
<SubNav title="Modern Light Data" tone="dark" sticky activeId={tab} onSelect={setTab}
  items={[{ id: 'overview', label: 'Overview' }, { id: 'pricing', label: 'Pricing' }]}
  action={<Button variant="primary-inverse">Try it free</Button>} />
~~~

- Dark: ink-deep band, gold-soft 67×5 bar under the active item. Light: white band, ink bar.
