The corporate-index content card — white, 15px radius, 32px padding, headline + copy + action + half-width image.

~~~jsx
<ContentCard title="Customer results" body="Copy in 16/350."
  action={<Button>Read the stories</Button>}
  media={<MediaFrame radius="xl" ratio="4 / 3" />}>
  <StatPanel items={['40% lower cost', '3× faster close']} />
</ContentCard>
~~~

- Sits on a canvas-warm band; it reads as raised because it is lighter. No shadow, no border.
- Index template only. On product pages use ProductCard (8px).
