Data table with a canvas-tint 12px header, 16px rows divided by hairlines, inside an 8px hairline frame.

~~~jsx
<DataTable columns={[{ key: 'name', label: 'Name' }, { key: 'cost', label: 'Cost', align: 'right' }]}
  rows={[{ id: 1, name: 'orders-prod', cost: '$412.00' }]} />
~~~

- Use column.render for status text or links; keep status as plain text, not coloured pills.
