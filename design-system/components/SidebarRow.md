App-shell sidebar row at the 8px card radius; the active row fills with the action charcoal.

~~~jsx
<nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
  <SidebarRow icon="layout-dashboard" label="Overview" active />
  <SidebarRow icon="database" label="Databases" count={12} />
</nav>
~~~
