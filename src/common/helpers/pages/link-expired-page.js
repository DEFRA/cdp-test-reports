import { escapeHtml, page } from './page.js'

export function linkExpiredPage(portalUrl, suite) {
  const portalLink = portalUrl
    ? `<p><a href="${escapeHtml(`${portalUrl}/test-suites/${encodeURIComponent(suite)}`)}">Open ${escapeHtml(suite)} in the Portal</a></p>`
    : ''

  return page(
    'Open this report from the Portal',
    `<h1>Open this report from the Portal</h1>
<div class="panel">
<p>Your access to this report has expired, or the link was opened outside the Portal. Report links only work in the browser that opened them from the Portal, for one hour.</p>
${portalLink}
</div>`
  )
}
