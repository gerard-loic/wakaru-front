import { Fragment, useMemo } from "react"
import {
  hideMastered,
  rubySegments,
  useFurigana,
  useMasteredKanjis,
  type ReadingToken,
} from "@/lib/furigana"

/**
 * Texte japonais avec ses furigana (`<ruby>`) quand l'utilisateur les a
 * activés et que les éléments (texte + lecture) sont connus ; sinon le texte
 * brut. Les kanjis maîtrisés perdent leur lecture si l'utilisateur l'a demandé.
 */
export default function Furigana({
  text,
  tokens,
}: {
  text: string
  /** Éléments couvrant `text` dans l'ordre, ou `null` s'ils ne sont pas (encore) chargés. */
  tokens: readonly ReadingToken[] | null | undefined
}) {
  const enabled = useFurigana()
  const mastered = useMasteredKanjis()
  const segments = useMemo(() => {
    const all = enabled && tokens?.length ? rubySegments(text, tokens) : null
    return all && hideMastered(all, mastered)
  }, [enabled, mastered, text, tokens])

  if (!segments) return <>{text}</>
  return (
    <>
      {segments.map((s, i) =>
        s.rt ? (
          <ruby key={i}>
            {s.base}
            <rt>{s.rt}</rt>
          </ruby>
        ) : (
          <Fragment key={i}>{s.base}</Fragment>
        ),
      )}
    </>
  )
}
