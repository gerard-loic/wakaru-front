import { SyloApiError, sylo } from "@/lib/sylo"
import { useRemote, type Remote } from "@/lib/useRemote"
import { toStory, type StoryEntry, type StoryRecord } from "@/features/stories/storyModel"

export type UseStory = Omit<Remote<StoryEntry | null>, "data"> & {
  /** Histoire chargée, ou `null` tant qu'elle ne l'est pas. */
  story: StoryEntry | null
}

/** Détail d'une histoire (`GET /stories/<id>`). */
export function useStory(id: number): UseStory {
  const { data, ...remote } = useRemote<StoryEntry | null>(
    async () => {
      const record = await sylo.get<StoryRecord>("stories", id).catch((err) => {
        if (err instanceof SyloApiError && err.status === 404) {
          throw new SyloApiError("Cette histoire n'existe pas ou a été supprimée.", {
            code: err.code,
            status: 404,
          })
        }
        throw err
      })
      return toStory(record)
    },
    null,
    [id],
  )
  return { ...remote, story: data }
}
