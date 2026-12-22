Single-line text field — the masthead search treatment, reused for every form.

~~~jsx
<TextInput icon="search" placeholder="Search" />
<TextInput label="Work email" type="email" error="Enter a valid email address" />
~~~

- Border is field-border (#d4cfca), one step darker than hairline, so a field reads as interactive.
- Focus swaps the border to focus teal; error swaps it to error red and shows a 12px message.
