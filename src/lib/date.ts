/** Local calendar day as YYYY-MM-DD. Offset = minutes east of UTC; defaults to the device time zone. */
export function localDay(d: Date = new Date(), tzOffsetMinutes = -d.getTimezoneOffset()): string {
  return new Date(d.getTime() + tzOffsetMinutes * 60_000).toISOString().slice(0, 10)
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
