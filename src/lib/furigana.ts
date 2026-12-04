import { createContext, useContext } from "react"

/**
 * Furigana : lecture en petit au-dessus des kanjis d'une phrase, à partir de
 * ses éléments (`sentence_tokens` : texte + lecture). Activés par la
 * préférence `users.is_furigana` de l'utilisateur connecté.
 */

/** Préférences furigana de l'utilisateur connecté, fournies par `AppLayout`. */
export interface FuriganaSettings {
  /** Furigana affichés (`is_furigana`). */
  enabled: boolean
  /**
   * Kanjis maîtrisés dont la lecture est masquée
   * (`is_furigana_only_if_not_mastered`) ; vide si l'option est désactivée.
   */
  mastered: ReadonlySet<string>
}

const NO_MASTERED: ReadonlySet<string> = new Set()

export const FuriganaContext = createContext<FuriganaSettings>({
  enabled: false,
  mastered: NO_MASTERED,
})

/** `true` si l'utilisateur connecté veut voir les furigana. */
export function useFurigana(): boolean {
  return useContext(FuriganaContext).enabled
}

/** Kanjis maîtrisés dont la lecture est masquée (vide : aucun). */
export function useMasteredKanjis(): ReadonlySet<string> {
  return useContext(FuriganaContext).mastered
}

/** Élément de phrase portant une lecture. */
export interface ReadingToken {
  text: string
  reading: string
}

/** Un mot du vocabulaire comme élément unique : sa lecture couvre son écriture. */
export function wordTokens(writing: string, reading: string): ReadingToken[] {
  return [{ text: writing, reading }]
}

/** Morceau de texte, avec sa lecture (`rt`) s'il contient des kanjis. */
export interface RubySegment {
  base: string
  rt?: string
}

/** Kanji (y compris 々, 〆 et les ヶ/ヵ de 一ヶ月), qui appelle une lecture. */
const KANJI = /[㐀-䶿一-鿿豈-﫿々〆ヵヶ]/

/** Katakana -> hiragana (les lectures peuvent être dans l'un ou l'autre). */
function toHiragana(text: string): string {
  return text.replace(/[ァ-ヶ]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0x60),
  )
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Répartit la lecture d'un élément sur ses kanjis : les kana du texte
 * (okurigana) restent sans lecture. Ex. : 食べます / たべます ->
 * [食 (た), べます]. Si la lecture ne se laisse pas aligner, elle couvre
 * l'élément entier.
 */
export function alignReading(text: string, reading: string): RubySegment[] {
  if (!reading || !KANJI.test(text)) return [{ base: text }]

  const runs: { base: string; kanji: boolean }[] = []
  for (const ch of text) {
    const kanji = KANJI.test(ch)
    const last = runs[runs.length - 1]
    if (last && last.kanji === kanji) last.base += ch
    else runs.push({ base: ch, kanji })
  }

  const kana = toHiragana(reading)
  const pattern = runs
    .map((r) => (r.kanji ? "(.+?)" : `(${escapeRegExp(toHiragana(r.base))})`))
    .join("")
  const match = new RegExp(`^${pattern}$`, "u").exec(kana)
  if (!match) return [{ base: text, rt: kana }]

  return runs.map((r, i) => (r.kanji ? { base: r.base, rt: match[i + 1] } : { base: r.base }))
}

/**
 * Retire la lecture des morceaux dont tous les kanjis sont maîtrisés : un
 * groupe (東京 / とうきょう) la garde tant qu'un de ses kanjis ne l'est pas.
 */
export function hideMastered(
  segments: RubySegment[],
  mastered: ReadonlySet<string>,
): RubySegment[] {
  if (mastered.size === 0) return segments
  return segments.map((s) => {
    if (!s.rt) return s
    const kanjis = [...s.base].filter((ch) => KANJI.test(ch))
    return kanjis.every((ch) => mastered.has(ch)) ? { base: s.base } : s
  })
}

/**
 * Découpe `text` en morceaux annotés à partir de ses éléments, qui doivent le
 * recouvrir dans l'ordre (les blancs du texte absents des éléments sont
 * tolérés). Renvoie `null` si les éléments ne correspondent pas au texte :
 * il s'affiche alors sans furigana.
 */
export function rubySegments(
  text: string,
  tokens: readonly ReadingToken[],
): RubySegment[] | null {
  const segments: RubySegment[] = []
  let i = 0
  for (const t of tokens) {
    if (!t.text) continue
    while (!text.startsWith(t.text, i) && /\s/.test(text[i] ?? "")) {
      segments.push({ base: text[i] })
      i++
    }
    if (!text.startsWith(t.text, i)) return null
    segments.push(...alignReading(t.text, t.reading))
    i += t.text.length
  }
  const rest = text.slice(i)
  if (rest.trim()) return null
  if (rest) segments.push({ base: rest })
  return segments
}
