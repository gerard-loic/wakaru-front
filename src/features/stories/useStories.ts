import { useMemo } from "react"
import { sylo } from "@/lib/sylo"
import { usePagedRemote } from "@/lib/usePagedRemote"
import type { Pagination } from "@/lib/usePagination"
import { toStory, type StoryEntry, type StoryRecord } from "@/features/stories/storyModel"

export interface UseStories {
  /** Histoires de la page courante. */
  stories: StoryEntry[]
  loading: boolean
  error: string | null
  reload: () => void
  pagination: Pagination
}

/** Histoires par page. */
const PAGE_SIZE = 20

/**
 * Histoires paginées côté API (`GET /stories`). Pas de filtre : seule la liste
 * simple est autorisée aux utilisateurs.
 */
export function useStories(): UseStories {
  const page = usePagedRemote<StoryRecord>(
    ({ page, pageSize }) =>
      sylo.list<StoryRecord>("stories", {
        page,
        limit: pageSize,
        orderby: ["id.ASC"],
      }),
    { pageSize: PAGE_SIZE, deps: [] },
  )

  const stories = useMemo(() => page.data.map(toStory), [page.data])

  return {
    stories,
    loading: page.loading,
    error: page.error,
    reload: page.reload,
    pagination: page.pagination,
  }
}
