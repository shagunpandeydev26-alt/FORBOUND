/**
 * Collision-resistant id with a fallback for hosts where
 * `crypto.randomUUID` is unavailable (it requires a secure context).
 */
export function createId(prefix: string): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return `${prefix}-${cryptoApi.randomUUID()}`
  }
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
    const hex = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    return `${prefix}-${hex}`
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 12)}`
}
