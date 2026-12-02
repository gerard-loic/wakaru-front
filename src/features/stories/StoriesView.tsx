import { useRef } from "react"
import type { Pagination as PaginationState } from "@/lib/usePagination"
import { SectionHead } from "@/components/SectionHead"
import { Empty } from "@/components/Empty"
import { Pagination } from "@/components/Pagination"
import type { StoryEntry } from "@/features/stories/storyModel"

export default function StoriesView({
  stories,
  loading = false,
  error = null,
  onRetry,
  pagination,
  onOpen,
}: {
  stories: StoryEntry[]
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  pagination: PaginationState
  /** Ouvre une histoire. */
  onOpen: (id: number) => void
}) {
  const firstLoad = loading && stories.length === 0

  const listRef = useRef<HTMLDivElement>(null)
  const goToPage = (page: number) => {
    pagination.setPage(page)
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const count = firstLoad
    ? "Chargement…"
    : `${pagination.total} histoire${pagination.total > 1 ? "s" : ""}`

  return (
    <div>
      <SectionHead title="Histoires" jp="物語" count={count} />

      {error ? (
        <div
          role="alert"
          className="border border-ember/40 bg-ember/5 px-4 py-6 flex flex-col items-center gap-3 text-center"
        >
          <p className="mono text-xs text-ember">{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mono text-xs uppercase tracking-[0.1em] text-ember hover:text-ember-soft underline underline-offset-4"
            >
              Réessayer
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            ref={listRef}
            aria-busy={loading}
            className={
              "grid gap-4 lg:grid-cols-2 scroll-mt-6 transition-opacity " +
              (loading && !firstLoad ? "opacity-50" : "")
            }
          >
            {firstLoad ? (
              Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-36 border border-line bg-panel animate-pulse" />
              ))
            ) : stories.length === 0 ? (
              <div className="border border-line lg:col-span-2">
                <Empty />
              </div>
            ) : (
              stories.map((s) => (
                <StoryCard key={s.id} story={s} onOpen={() => onOpen(s.id)} />
              ))
            )}
          </div>

          <Pagination
            className="mt-6"
            page={pagination.page}
            pageCount={pagination.pageCount}
            onChange={goToPage}
            start={pagination.start}
            end={pagination.end}
            total={pagination.total}
            unit="histoires"
          />
        </>
      )}
    </div>
  )
}

function StoryCard({ story: s, onOpen }: { story: StoryEntry; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group text-left border border-line bg-panel p-5 hover:border-ember transition-colors cursor-pointer flex flex-col"
    >
      <h2 className="display text-xl font-700 leading-tight group-hover:text-ember transition-colors">
        {s.title}
      </h2>
      {s.summary && <p className="text-sm text-chalk/80 mt-2">{s.summary}</p>}
      {s.japanese && (
        <p className="jp text-base text-fog mt-3 line-clamp-2">{s.japanese}</p>
      )}
      <div className="flex items-center mt-auto pt-4">
        <span className="ml-auto mono text-[10px] uppercase tracking-[0.1em] text-fog group-hover:text-ember transition-colors">
          Lire →
        </span>
      </div>
    </button>
  )
}
