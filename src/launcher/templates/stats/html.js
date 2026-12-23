// html`<b>${name}</b>` builds markup: whatever is put into it is escaped,
// unless it's html itself. A list is joined; null, undefined and false are
// left out. Setting innerHTML takes the result as it is.
class Html {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

function html(strings, ...values) {
  return new Html(strings.reduce((text, part, i) => text + markup(values[i - 1]) + part));
}

function markup(value) {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(markup).join("");
  if (value == null || value === false) return "";
  return String(value).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
}
