export type NotificationPreferences = {
  push: boolean
  dailyReminders: boolean
  emails: boolean
}

const preferenceKey = (userId: string) => `sessio:notifications:${userId}`

const defaults: NotificationPreferences = {
  push: false,
  dailyReminders: false,
  emails: false,
}

export function readNotificationPreferences(
  userId: string,
): NotificationPreferences {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(preferenceKey(userId)) ?? "null",
    )
    if (!stored || typeof stored !== "object") return { ...defaults }
    const values = stored as Partial<NotificationPreferences>
    return {
      push: values.push === true,
      dailyReminders: values.dailyReminders === true,
      emails: values.emails === true,
    }
  } catch {
    return { ...defaults }
  }
}

export function saveNotificationPreferences(
  userId: string,
  values: NotificationPreferences,
) {
  localStorage.setItem(preferenceKey(userId), JSON.stringify(values))
}

export function clearNotificationPreferences(userId: string) {
  localStorage.removeItem(preferenceKey(userId))
}
