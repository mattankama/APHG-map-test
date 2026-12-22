Modal dialog — white 8px card bounded by a hairline, no shadow, over a 40% ink scrim.

~~~jsx
<Modal open={open} title="Delete database?" onClose={close}
  actions={<><Button variant="tertiary" onClick={close}>Cancel</Button><Button onClick={del}>Delete</Button></>}>
  This permanently removes orders-prod and its backups.
</Modal>
~~~

- inline renders the card without the scrim.
