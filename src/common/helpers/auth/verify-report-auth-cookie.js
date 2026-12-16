import { createHmac, timingSafeEqual } from 'node:crypto'

function parseClaims(payload) {
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString())
  } catch {
    return null
  }
}

function hasValidSignature(payload, signature, secret) {
  const expected = createHmac('sha256', secret).update(payload).digest()
  const actual = Buffer.from(signature, 'base64url')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/**
 * Checks a cookie value signed by cdp-portal-frontend (signReportAuthCookie) grants this run's report.
 * @returns {{ oid: string } | null} the claims when valid, otherwise null
 */
export function verifyReportAuthCookie({
  value,
  environment,
  suite,
  runId,
  secret,
  nowEpochSeconds = Math.floor(Date.now() / 1000)
}) {
  const [payload, signature, ...rest] = value.split('.')
  if (!payload || !signature || rest.length) {
    return null
  }

  if (!hasValidSignature(payload, signature, secret)) {
    return null
  }

  const claims = parseClaims(payload)
  const isForThisRun =
    claims?.env === environment &&
    claims?.suite === suite &&
    claims?.runId === runId
  const isUnexpired =
    Number.isInteger(claims?.exp) && claims.exp > nowEpochSeconds

  return isForThisRun && isUnexpired && typeof claims.oid === 'string'
    ? claims
    : null
}
