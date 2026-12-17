export const tabs = [
  { id: "statistics", label: "Statistiques" },
  { id: "avatar", label: "Avatar" },
  { id: "home", label: "Accueil" },
  { id: "active-pause", label: "Pause active" },
  { id: "settings", label: "Paramètres" },
] as const

export type PageId = (typeof tabs)[number]["id"]
