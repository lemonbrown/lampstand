// Returns the calendar slot number (1-indexed) for session week W, accounting for skip slots
export function calendarSlotForWeek(week: number, skipSlots: number[]): number {
  const sorted = [...skipSlots].sort((a, b) => a - b)
  let slot = 0
  let sessionCount = 0
  while (sessionCount < week) {
    slot++
    if (!sorted.includes(slot)) sessionCount++
  }
  return slot
}

// Returns YYYY-MM-DD for a session week (for use as date picker default), or null
export function sessionIso(
  startDate: string | null,
  cadenceDays: number,
  week: number,
  skipSlots: number[],
): string | null {
  if (!startDate) return null
  const slot = calendarSlotForWeek(week, skipSlots)
  const d = new Date(startDate + "T00:00:00")
  d.setDate(d.getDate() + (slot - 1) * cadenceDays)
  return d.toISOString().slice(0, 10)
}

// Returns formatted date string ("Jun 21") for a session week, or null if no start date
export function sessionDate(
  startDate: string | null,
  cadenceDays: number,
  week: number,
  skipSlots: number[],
): string | null {
  if (!startDate) return null
  const slot = calendarSlotForWeek(week, skipSlots)
  const d = new Date(startDate + "T00:00:00")
  d.setDate(d.getDate() + (slot - 1) * cadenceDays)
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

// Returns YYYY-MM-DD for a given slot (used for holiday checking and break display)
export function slotToDate(startDate: string, cadenceDays: number, slot: number): string {
  const d = new Date(startDate + "T00:00:00")
  d.setDate(d.getDate() + (slot - 1) * cadenceDays)
  return d.toISOString().slice(0, 10)
}

// Returns a formatted display string for a skip slot date
export function formatSkipDate(startDate: string, cadenceDays: number, slot: number): string {
  const dateStr = slotToDate(startDate, cadenceDays, slot)
  const d = new Date(dateStr + "T00:00:00")
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

// Well-known US holidays — returns holiday name if the date matches, null otherwise
export function getHolidayName(dateStr: string): string | null {
  const d = new Date(dateStr + "T00:00:00")
  const month = d.getMonth() + 1
  const day = d.getDate()
  const year = d.getFullYear()

  // Fixed-date holidays
  if (month === 1 && day === 1)   return "New Year's Day"
  if (month === 7 && day === 4)   return "Independence Day"
  if (month === 12 && day === 24) return "Christmas Eve"
  if (month === 12 && day === 25) return "Christmas"
  if (month === 12 && day === 31) return "New Year's Eve"

  // Thanksgiving: 4th Thursday of November
  if (month === 11 && nthWeekday(year, 11, 4, 4) === day) return "Thanksgiving"

  // Memorial Day: last Monday of May
  if (month === 5 && lastWeekday(year, 5, 1) === day) return "Memorial Day"

  // Labor Day: 1st Monday of September
  if (month === 9 && nthWeekday(year, 9, 1, 1) === day) return "Labor Day"

  // Easter Sunday (approximate — Western)
  if (easterDay(year) === dateStr) return "Easter"

  return null
}

function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  // weekday: 0=Sun,1=Mon,...,6=Sat  n: 1=first, 2=second, etc.
  const d = new Date(year, month - 1, 1)
  const first = d.getDay()
  let day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
  return day
}

function lastWeekday(year: number, month: number, weekday: number): number {
  // Last occurrence of weekday in month
  const last = new Date(year, month, 0).getDate() // last day of month
  const d = new Date(year, month - 1, last)
  const diff = (d.getDay() - weekday + 7) % 7
  return last - diff
}

function easterDay(year: number): string {
  // Anonymous Gregorian algorithm
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}
