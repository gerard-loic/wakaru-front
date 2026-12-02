import { useState } from "react"
import { sf, sylo } from "@/lib/sylo"
import { usePagination, type Pagination } from "@/lib/usePagination"
import { useRemote } from "@/lib/useRemote"
import type { FavoriteKind } from "@/features/favorites/favoriteStore"
import type { KanaEntry } from "@/features/kana/KanaView"
import { toKanaEntry, type KanaRecord } from "@/features/kana/useKanas"
import {
  KANJI_RELATIONS,
  WITH_KNOWLEDGE,
  toKanji,
  type KanjiEntry,
  type KanjiRecord,
} from "@/features/kanji/kanjiModel"
import {
  SENTENCE_RELATIONS,
  toSentence,
  type SentenceEntry,
  type SentenceRecord,
} from "@/features/sentences/sentenceModel"
import {
  WORD_RELATIONS,
  toWord,
  type VocabWord,
  type WordRecord,
} from "@/features/vocab/wordModel"

/** Éléments d'une page de favoris, prêts à afficher. */
export type FavoriteItems =
  | { kind: "word"; items: VocabWord[] }
  | { kind: "kanji"; items: KanjiEntry[] }
  | { kind: "sentence"; items: SentenceEntry[] }
  | { kind: "hiragana" | "katakana"; items: KanaEntry[] }

export interface UseFavoriteItems {
  /** Éléments de la page courante, dans l'ordre des favoris (plus récent d'abord). */
  data: FavoriteItems
  loading: boolean
  error: string | null
  reload: () => void
  pagination: Pagination
}

/** Éléments par page : les kana tiennent dans une grille dense. */
const PAGE_SIZE: Record<FavoriteKind, number> = {
  word: 20,
  kanji: 20,
  sentence: 10,
  hiragana: 50,
  katakana: 50,
}

/** Les lignes de la page des favoris n'affichent pas les thèmes. */
const NO_THEME_NAMES = new Map<number, string>()

/**
 * Éléments mis en favori d'un type, paginés côté client sur la liste des
 * favoris (`ids`, du plus récent au plus ancien). Seule la page courante est
 * chargée, par les routes habituelles de chaque entité : mêmes relations et
 * même maîtrise que dans les listes.
 */
export function useFavoriteItems(
  kind: FavoriteKind,
  ids: number[],
  knowledgeVersion: number,
): UseFavoriteItems {
  const pagination = usePagination({ total: ids.length, pageSize: PAGE_SIZE[kind] })

  // Changement d'onglet : retour à la première page, ajusté pendant le rendu.
  const [lastKind, setLastKind] = useState(kind)
  if (kind !== lastKind) {
    setLastKind(kind)
    pagination.setPage(1)
  }

  const pageIds = ids.slice(pagination.start, pagination.end)
  const remote = useRemote<FavoriteItems>(
    () => loadItems(kind, pageIds),
    emptyItems(kind),
    [kind, pageIds.join(","), knowledgeVersion],
  )

  // Données d'un autre onglet encore affichées pendant le chargement : on les masque.
  const data = remote.data.kind === kind ? remote.data : emptyItems(kind)
  return { ...remote, data, pagination }
}

function emptyItems(kind: FavoriteKind): FavoriteItems {
  return { kind, items: [] } as FavoriteItems
}

async function loadItems(kind: FavoriteKind, ids: number[]): Promise<FavoriteItems> {
  if (ids.length === 0) return emptyItems(kind)
  const params = { filter: sf.in("id", ids), limit: ids.length }

  if (kind === "word") {
    const { data } = await sylo.query<WordRecord>("words", {
      ...params,
      with: WORD_RELATIONS,
      extra: WITH_KNOWLEDGE,
    })
    return { kind, items: inOrder(ids, data).map((r) => toWord(r, NO_THEME_NAMES)) }
  }
  if (kind === "kanji") {
    const { data } = await sylo.query<KanjiRecord>("kanjis", {
      ...params,
      with: KANJI_RELATIONS,
      extra: WITH_KNOWLEDGE,
    })
    return { kind, items: inOrder(ids, data).map(toKanji) }
  }
  if (kind === "sentence") {
    const { data } = await sylo.query<SentenceRecord>("sentences", {
      ...params,
      with: SENTENCE_RELATIONS,
      extra: WITH_KNOWLEDGE,
    })
    return { kind, items: inOrder(ids, data).map(toSentence) }
  }
  const { data } = await sylo.query<KanaRecord>(`${kind}s`, {
    ...params,
    extra: WITH_KNOWLEDGE,
  })
  return { kind, items: inOrder(ids, data).map((r) => toKanaEntry(kind, r)) }
}

/** Remet les enregistrements dans l'ordre des favoris ; ignore les éléments disparus. */
function inOrder<T extends { id: number }>(ids: number[], records: T[]): T[] {
  const byId = new Map(records.map((r) => [r.id, r]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}
