import { useMemo } from "react"
import { sylo } from "@/lib/sylo"
import { useRemote } from "@/lib/useRemote"
import type { FuriganaSettings } from "@/lib/furigana"
import type { CurrentUser } from "@/layout/useCurrentUser"

const NONE: ReadonlySet<string> = new Set()

/**
 * Préférences furigana de l'utilisateur connecté, pour `FuriganaContext`.
 * Avec `furiganaOnlyIfNotMastered`, charge ses kanjis maîtrisés
 * (`GET /users/me/mastered_kanjis`, une liste de caractères) et les recharge
 * quand `knowledgeVersion` change (résultat d'exercice enregistré).
 *
 * Pendant le premier chargement, les furigana restent masqués : ils
 * n'apparaissent pas pour disparaître aussitôt. En cas d'échec, ils sont
 * affichés sur tous les kanjis.
 */
export function useFuriganaSettings(
  user: CurrentUser | null,
  knowledgeVersion: number,
): FuriganaSettings {
  const enabled = user?.furigana === true
  const filter = enabled && user?.furiganaOnlyIfNotMastered === true

  const { data, status } = useRemote<ReadonlySet<string> | null>(
    async () => {
      if (!filter) return null
      const { data } = await sylo.call<string[]>("GET", "/users/me/mastered_kanjis")
      return new Set(data)
    },
    null,
    [filter, knowledgeVersion],
  )

  return useMemo(() => {
    if (!filter) return { enabled, mastered: NONE }
    if (data) return { enabled, mastered: data }
    // Pas encore chargé : masqués ; échec : tous affichés.
    return { enabled: status === "error", mastered: NONE }
  }, [enabled, filter, data, status])
}
