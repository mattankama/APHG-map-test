A white, hairline-bordered 12px-radius entry tile — the row of product entry points under the index masthead.

~~~jsx
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 16 }}>
  <NavTile icon="database" label="Data" />
  <NavTile icon="cloud" label="Cloud" />
</div>
~~~

- Hover darkens the border to field-border; active uses an ink border.
