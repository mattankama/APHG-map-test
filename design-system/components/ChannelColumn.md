One of three contact-channel columns: outline icon, 24/800 heading, short copy, link; separated by 2px divider rules.

~~~jsx
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
  <ChannelColumn divider={false} icon="message-circle" title="Chat" body="…" link={<InlineLink>Start a chat</InlineLink>} />
  <ChannelColumn icon="phone" title="Call" body="…" link={<InlineLink>+1 800 000 0000</InlineLink>} />
</div>
~~~

- Drop the divider when columns stack on narrow screens.
