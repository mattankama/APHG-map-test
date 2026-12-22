The 85px white site header, identical on every page: menu, wordmark, search and utility icons.

~~~jsx
<Masthead onMenu={openMenu} onSearch={(q) => go('/search?q=' + q)} />
<Masthead search={false} actions={[{ icon: 'user', label: 'Account' }]} />
~~~

- No border, no shadow; it separates from the hero by tone alone.
