import { useEffect, useState } from "react"
import { sf, sylo } from "@/lib/sylo"
import type { ReadingToken } from "@/lib/furigana"
import type { TokenRecord } from "@/features/sentences/sentenceModel"

/**
 * Lectures des éléments d'une phrase (`sentence_tokens`), pour les furigana
 * des listes. Les demandes faites pendant un même rendu sont regroupées en
 * une seule requête (`sentence_id IN (…)`) et le résultat est gardé en cache
 * pour la session.
 */

type Readings = ReadingToken[]

const cache = new Map<number, Promise<Readings | null>>()
let queue = new Map<number, (r: Readings | null) => void>()

/** Phrases par requête : garde le filtre `IN (…)` raisonnable. */
const BATCH = 50

function flush() {
  const batch = queue
  queue = new Map()
  const ids = [...batch.keys()]
  for (let i = 0; i < ids.length; i += BATCH) {
    const chunk = ids.slice(i, i + BATCH)
    sylo
      .queryAll<TokenRecord>("sentence_tokens", {
        filter: sf.in("sentence_id", chunk),
        orderby: "id.ASC",
      })
      .then((rows) => {
        const bySentence = new Map<number, Readings>()
        for (const t of rows) {
          if (t.deleted_at != null || t.sentence_id == null) continue
          const list = bySentence.get(t.sentence_id) ?? []
          list.push({ text: t.text ?? "", reading: t.reading ?? "" })
          bySentence.set(t.sentence_id, list)
        }
        for (const id of chunk) batch.get(id)!(bySentence.get(id) ?? [])
      })
      .catch(() => {
        // Échec non bloquant : texte sans furigana, nouvel essai au prochain affichage.
        for (const id of chunk) {
          cache.delete(id)
          batch.get(id)!(null)
        }
      })
  }
}

function loadReadings(id: number): Promise<Readings | null> {
  let p = cache.get(id)
  if (!p) {
    p = new Promise((resolve) => {
      if (queue.size === 0) queueMicrotask(flush)
      queue.set(id, resolve)
    })
    cache.set(id, p)
  }
  return p
}

/** Renseigne le cache avec des éléments déjà chargés (détail d'une phrase). */
export function primeReadings(id: number, tokens: readonly ReadingToken[]) {
  if (!tokens.length) return
  const readings = tokens.map((t) => ({ text: t.text, reading: t.reading }))
  cache.set(id, Promise.resolve(readings))
}

/** Lectures de la phrase `id`, chargées seulement si `enabled` ; `null` tant qu'elles ne le sont pas. */
export function useSentenceReadings(id: number, enabled: boolean): Readings | null {
  const [state, setState] = useState<{ id: number; readings: Readings | null }>({
    id,
    readings: null,
  })

  useEffect(() => {
    if (!enabled) return
    let live = true
    loadReadings(id).then((readings) => {
      if (live) setState({ id, readings })
    })
    return () => {
      live = false
    }
  }, [id, enabled])

  return enabled && state.id === id ? state.readings : null
}
