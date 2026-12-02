import { useEffect, useSyncExternalStore } from "react"
import type { SyloListMeta } from "@/lib/SyloConnector"
import { sylo, syloErrorMessage } from "@/lib/sylo"

/**
 * Favoris de l'utilisateur connecté (`/favorites/me`), partagés par toute
 * l'application : les étoiles des fiches et la page « Mes favoris » lisent la
 * même liste, chargée une fois puis tenue à jour localement à chaque ajout ou
 * retrait.
 */

/** Valeurs de `favorites.entity_name` acceptées par l'API (comme `user_knowledges`). */
export type FavoriteKind = "word" | "kanji" | "sentence" | "hiragana" | "katakana"

const KINDS: readonly string[] = ["word", "kanji", "sentence", "hiragana", "katakana"]

/** Élément mis en favori. */
export interface FavoriteRef {
  kind: FavoriteKind
  id: number
}

/** Enregistrement de `GET /favorites/me` (l'élément `item` n'est pas utilisé ici). */
interface FavoriteRecord {
  id: number
  entity_name: string | null
  entity_id: number | null
}

export interface FavoritesState {
  status: "idle" | "loading" | "ready" | "error"
  /** Favoris, du plus récent au plus ancien. */
  items: FavoriteRef[]
  /** Message d'erreur prêt à afficher, ou `null`. */
  error: string | null
}

/** Favoris lus par page (200 max côté Sylo). */
const PAGE_SIZE = 200

let state: FavoritesState = { status: "idle", items: [], error: null }
const listeners = new Set<() => void>()
/** Chargement en cours, partagé par tous les composants qui le demandent. */
let loading: Promise<void> | null = null
/** Incrémenté à la déconnexion : une réponse arrivée ensuite est ignorée. */
let generation = 0
/** Ajouts / retraits en cours (`kind:id`) : un double clic n'envoie qu'une requête. */
const pending = new Set<string>()

function setState(next: Partial<FavoritesState>): void {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const keyOf = (kind: FavoriteKind, id: number) => `${kind}:${id}`
const same = (kind: FavoriteKind, id: number) => (f: FavoriteRef) =>
  f.kind === kind && f.id === id

// Changement d'utilisateur : les favoris du précédent ne doivent pas rester affichés.
sylo.onAuthChange(() => {
  generation++
  loading = null
  pending.clear()
  setState({ status: "idle", items: [], error: null })
})

/** Charge les favoris s'ils ne le sont pas déjà (ou après une erreur). */
export function loadFavorites(): Promise<void> {
  if (loading) return loading
  if (state.status === "ready") return Promise.resolve()
  const gen = generation
  setState({ status: "loading", error: null })
  loading = fetchAll()
    .then((items) => {
      if (gen === generation) setState({ status: "ready", items })
    })
    .catch((err) => {
      if (gen === generation) setState({ status: "error", error: syloErrorMessage(err) })
    })
    .finally(() => {
      if (gen === generation) loading = null
    })
  return loading
}

async function fetchAll(): Promise<FavoriteRef[]> {
  const records: FavoriteRecord[] = []
  for (let page = 1; ; page++) {
    const { data, meta } = await sylo.call<FavoriteRecord[]>("GET", "/favorites/me", {
      query: { limit: PAGE_SIZE, page },
    })
    records.push(...data)
    const total = (meta as SyloListMeta | undefined)?.total ?? records.length
    if (data.length < PAGE_SIZE || records.length >= total) break
  }
  const seen = new Set<string>()
  return records.flatMap((r) => {
    if (!r.entity_name || !KINDS.includes(r.entity_name) || r.entity_id == null) return []
    const ref = { kind: r.entity_name as FavoriteKind, id: r.entity_id }
    const key = keyOf(ref.kind, ref.id)
    if (seen.has(key)) return []
    seen.add(key)
    return [ref]
  })
}

/**
 * Ajoute (`on`) ou retire un favori. La liste est mise à jour tout de suite,
 * puis rétablie si l'API refuse ; l'erreur est alors relancée.
 */
export async function setFavorite(
  kind: FavoriteKind,
  id: number,
  on: boolean,
): Promise<void> {
  const key = keyOf(kind, id)
  if (pending.has(key)) return
  pending.add(key)
  const gen = generation
  const index = state.items.findIndex(same(kind, id))
  if (on && index === -1) setState({ items: [{ kind, id }, ...state.items] })
  if (!on && index !== -1) setState({ items: state.items.filter((f) => !same(kind, id)(f)) })

  try {
    if (on) {
      await sylo.call("POST", "/favorites/me", { body: { entity_name: kind, entity_id: id } })
    } else {
      await sylo.call("DELETE", `/favorites/me/${kind}/${id}`)
    }
  } catch (err) {
    if (gen === generation) {
      const items = state.items.filter((f) => !same(kind, id)(f))
      // Retrait refusé : le favori reprend sa place dans la liste.
      if (!on && index !== -1) items.splice(Math.min(index, items.length), 0, { kind, id })
      setState({ items })
    }
    throw err
  } finally {
    pending.delete(key)
  }
}

/** Favoris de l'utilisateur connecté ; déclenche leur chargement au besoin. */
export function useFavorites(): FavoritesState {
  const snapshot = useSyncExternalStore(subscribe, () => state)
  // `idle` : jamais chargés, ou vidés par un changement d'utilisateur.
  useEffect(() => {
    if (snapshot.status === "idle") void loadFavorites()
  }, [snapshot.status])
  return snapshot
}

/** Recharge les favoris après une erreur de chargement. */
export function retryFavorites(): void {
  void loadFavorites()
}
