The product-page card — 8px radius, 24px padding, 18/800 heading over 16/400 copy and a link.

~~~jsx
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 32 }}>
  <ProductCard title="Autonomous database" body="…" link={<InlineLink arrow>Learn more</InlineLink>} />
</div>
~~~

- tone="warm" when the card sits on a white band; white when on soft/tint/warm.
- Product template only; never mix with the 15px ContentCard on one page.
