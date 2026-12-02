/** Histoire telle que renvoyée par Sylo (`/stories`). */
export interface StoryRecord {
  id: number
  title: string | null
  summary: string | null
  /** Texte japonais de l'histoire. */
  japanese: string | null
  /** Traduction française. */
  translation: string | null
  created_at?: string | null
}

/** Histoire prête à afficher. */
export interface StoryEntry {
  id: number
  title: string
  summary: string
  japanese: string
  translation: string
}

export function toStory(r: StoryRecord): StoryEntry {
  return {
    id: r.id,
    title: r.title?.trim() || "Sans titre",
    summary: r.summary?.trim() ?? "",
    japanese: r.japanese?.trim() ?? "",
    translation: r.translation?.trim() ?? "",
  }
}

/** Découpe un texte en paragraphes (une ligne non vide = un paragraphe). */
export function paragraphs(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}
