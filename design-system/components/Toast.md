Toast notification — white 8px surface bounded by a hairline instead of elevation.

~~~jsx
<Toast message="Database created" action={<InlineLink>View</InlineLink>} onClose={dismiss} />
<Toast tone="error" message="Backup failed. Try again." />
~~~

- Position bottom-left or bottom-centre, 24px from the edge. No shadow.
