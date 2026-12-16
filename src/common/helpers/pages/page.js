const htmlEscapes = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => htmlEscapes[char])

// Matches cdp-portal-frontend's GOV.UK body, headings, links and app-panel, so the page blends into the Portal
const styles = `
  body { margin: 0; padding: 20px; font-family: "GDS Transport", arial, sans-serif; font-size: 19px;
    line-height: 1.32; color: #0b0c0c; background: #fff; -webkit-font-smoothing: antialiased; }
  h1 { font-size: 36px; line-height: 1.11; font-weight: 700; margin: 0 0 30px; }
  h2 { font-size: 24px; line-height: 1.25; font-weight: 700; margin: 30px 0 10px;
    display: flex; align-items: center; gap: 8px; }
  p { margin: 0 0 15px; }
  ul { margin: 0 0 20px; padding-left: 20px; }
  li { margin-bottom: 5px; }
  ul.files { list-style: none; padding-left: 0; }
  a { color: #1d70b8; text-decoration-thickness: max(1px, .0625rem); text-underline-offset: .1578em; }
  .panel { padding: 20px; background: #f4f8fb; border: 1px solid #d2e2f1; border-radius: 4px; }
  .panel + .panel { margin-top: 10px; }
  .icon { width: 24px; height: 24px; flex: none; }
  .tick { fill: #0f7a52; }
  .error { fill: #ca3535; }
`

export function page(title, body) {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${styles}</style></head>
<body>
${body}
</body>
</html>
`
}
