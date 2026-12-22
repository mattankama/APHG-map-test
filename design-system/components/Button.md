The only action control — a small 4px-radius charcoal (or outline/wash) button that never grows louder than its label.

~~~jsx
<div style={{ display: 'flex', gap: 12 }}>
  <Button>Get started</Button>
  <Button variant="secondary">Contact sales</Button>
</div>
<Button variant="primary-inverse">Try it free</Button>  {/* on forest / deep bands */}
~~~

- Variants: primary, secondary (always to the right of a primary), tertiary (8% ink wash), primary-inverse, secondary-inverse.
- disabled → canvas-soft fill, disabled-ink label, hairline border.
- touch raises padding to 14px 16px. Never colour a button with brand red or a band colour.
