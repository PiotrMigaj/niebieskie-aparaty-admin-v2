/** Today's date (`YYYY-MM-DD`) in the gallery's timezone — v3 evaluates expiry in Europe/Warsaw. */
export function galleryTokenToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** Last valid day (inclusive) of a token: `createdAt + validDays`. Same formula as gallery-v3. */
export function galleryTokenValidUntil(createdAt: string, validDays: number): string {
  const [y, m, d] = createdAt.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d + validDays)).toISOString().slice(0, 10)
}
