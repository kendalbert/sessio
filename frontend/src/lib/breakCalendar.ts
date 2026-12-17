export type CalendarMonth = { year: number; month: number }

export type CalendarCategory =
  | "concentration"
  | "energy"
  | "relaxation"
  | "mobility"
  | "unclassified"

type LocalBreak = {
  roomId: string
  day: string
  category: CalendarCategory
}

const changeEvent = "sessio:break-calendar:changed"
const storageKey = (userId: string) => `sessio:break-calendar:v1:${userId}`

function calendarCategory(goal: unknown): CalendarCategory {
  switch (goal) {
    case "concentration":
    case "energy":
    case "relaxation":
    case "mobility":
      return goal
    default:
      return "unclassified"
  }
}

export function readCalendarSnapshot(userId: string | undefined): string {
  if (!userId) return "[]"
  try {
    return localStorage.getItem(storageKey(userId)) ?? "[]"
  } catch {
    return "[]"
  }
}

export function parseCalendarSnapshot(snapshot: string): LocalBreak[] {
  try {
    const data: unknown = JSON.parse(snapshot)
    if (!Array.isArray(data)) return []
    const records: LocalBreak[] = []
    const seen = new Set<string>()
    for (const value of data) {
      if (!value || typeof value !== "object") continue
      const record = value as Partial<LocalBreak>
      if (
        typeof record.roomId !== "string" ||
        typeof record.day !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(record.day) ||
        seen.has(record.roomId)
      )
        continue
      seen.add(record.roomId)
      records.push({
        roomId: record.roomId,
        day: record.day,
        category: calendarCategory(record.category),
      })
    }
    return records
  } catch {
    return []
  }
}

export function subscribeCalendar(onChange: () => void) {
  window.addEventListener(changeEvent, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(changeEvent, onChange)
    window.removeEventListener("storage", onChange)
  }
}

// A display-only history. The existing server summary remains authoritative.
// Record once per room and account, and only if a movement was completed.
export function rememberLocalBreak(
  userId: string,
  roomId: string,
  goal: string | null | undefined,
  completedMovements: number,
  now = new Date(),
) {
  if (!userId || !roomId || !(completedMovements > 0)) return
  try {
    const records = parseCalendarSnapshot(readCalendarSnapshot(userId))
    if (records.some((record) => record.roomId === roomId)) return
    records.push({
      roomId,
      day: now.toISOString().slice(0, 10),
      category: calendarCategory(goal),
    })
    localStorage.setItem(storageKey(userId), JSON.stringify(records))
    window.dispatchEvent(new Event(changeEvent))
  } catch {
    // Storage being blocked or full must never interrupt a pause or its summary.
  }
}

export function currentCalendarMonth(): CalendarMonth {
  const now = new Date()
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 }
}

export function shiftCalendarMonth(
  value: CalendarMonth,
  offset: number,
): CalendarMonth {
  const date = new Date(Date.UTC(value.year, value.month - 1 + offset, 1))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 }
}

export function monthKey(value: CalendarMonth): number {
  return value.year * 12 + value.month
}

export function calendarCells({
  year,
  month,
}: CalendarMonth): (string | null)[] {
  const firstDay = new Date(Date.UTC(year, month - 1, 1))
  const leading = (firstDay.getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells: (string | null)[] = Array.from({ length: leading }, () => null)
  for (let day = 1; day <= days; day++) {
    cells.push(
      new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10),
    )
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}
