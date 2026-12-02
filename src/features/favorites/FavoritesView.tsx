import { useId, useRef, type KeyboardEvent } from "react"
import { SectionHead } from "@/components/SectionHead"
import { Pagination } from "@/components/Pagination"
import { IconStar } from "@/components/icons"
import type { FavoriteKind } from "@/features/favorites/favoriteStore"
import type { UseFavoriteItems } from "@/features/favorites/useFavoriteItems"
import { KanaCell } from "@/features/kana/KanaView"
import { KanjiRow } from "@/features/kanji/KanjiView"
import { SentenceCard } from "@/features/sentences/SentencesView"
import { WordRow } from "@/features/vocab/VocabView"

/** Onglets, dans l'ordre d'affichage. */
export const FAVORITE_TABS: {
  key: FavoriteKind
  label: string
  jp: string
  /** Libellé des éléments (pagination). */
  unit: string
  /** Où ajouter un favori de ce type, pour l'état vide. */
  hint: string
}[] = [
  {
    key: "word",
    label: "Vocabulaire",
    jp: "単語",
    unit: "mots",
    hint: "Ajoute un mot avec l'étoile de sa fiche.",
  },
  {
    key: "kanji",
    label: "Kanji",
    jp: "漢字",
    unit: "kanji",
    hint: "Ajoute un kanji avec l'étoile de sa fiche.",
  },
  {
    key: "sentence",
    label: "Phrases",
    jp: "例文",
    unit: "phrases",
    hint: "Ajoute une phrase avec l'étoile de sa fiche.",
  },
  {
    key: "hiragana",
    label: "Hiragana",
    jp: "ひらがな",
    unit: "hiragana",
    hint: "Ajoute un hiragana avec l'étoile de sa case, page Hiragana.",
  },
  {
    key: "katakana",
    label: "Katakana",
    jp: "カタカナ",
    unit: "katakana",
    hint: "Ajoute un katakana avec l'étoile de sa case, page Katakana.",
  },
]

/** Page « Mes favoris » : un onglet par type d'élément. Purement présentationnelle. */
export default function FavoritesView({
  tab,
  onTabChange,
  counts,
  listLoading,
  listError,
  onRetryList,
  page,
  onOpenWord,
  onOpenKanji,
  onOpenSentence,
  onPractice,
}: {
  tab: FavoriteKind
  onTabChange: (tab: FavoriteKind) => void
  /** Nombre de favoris par type. */
  counts: Record<FavoriteKind, number>
  /** Liste des favoris en cours de chargement. */
  listLoading: boolean
  /** Échec du chargement de la liste des favoris. */
  listError: string | null
  onRetryList: () => void
  /** Éléments de la page courante de l'onglet. */
  page: UseFavoriteItems
  onOpenWord: (id: number) => void
  onOpenKanji: (id: number) => void
  onOpenSentence: (id: number) => void
  /** Entraînement sur tous les favoris ; absent si l'API ne le propose pas encore. */
  onPractice?: () => void
}) {
  const tabsId = useId()
  const panelId = `${tabsId}-panel`
  const listRef = useRef<HTMLDivElement>(null)
  const current = FAVORITE_TABS.find((t) => t.key === tab) ?? FAVORITE_TABS[0]
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const { data, pagination } = page
  const firstLoad =
    listLoading || (page.loading && data.items.length === 0 && counts[tab] > 0)
  const error = listError ?? page.error
  const onRetry = listError ? onRetryList : page.reload

  const goToPage = (p: number) => {
    pagination.setPage(p)
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <div>
      <SectionHead
        title="Mes favoris"
        jp="お気に入り"
        count={
          listLoading
            ? "Chargement…"
            : `${total} favori${total > 1 ? "s" : ""}`
        }
      >
        {onPractice && (
          <div className="flex justify-end">
          <button
            onClick={onPractice}
            title="Entraînement sur tous mes favoris, tous types confondus"
            className="mono text-[11px] uppercase tracking-[0.08em] px-3 py-2.5 bg-ember text-ink font-600 hover:bg-ember-soft transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="jp text-sm leading-none">練</span>
            M'exercer sur mes favoris
          </button>
          </div>
        )}
      </SectionHead>

      <FavoriteTabs
        id={tabsId}
        panelId={panelId}
        active={tab}
        counts={listLoading || listError ? null : counts}
        onChange={onTabChange}
      />

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${tabsId}-${tab}`}
        ref={listRef}
        className="scroll-mt-6"
      >
        {error ? (
          <div
            role="alert"
            className="border border-ember/40 bg-ember/5 px-4 py-6 flex flex-col items-center gap-3 text-center"
          >
            <p className="mono text-xs text-ember">{error}</p>
            <button
              onClick={onRetry}
              className="mono text-xs uppercase tracking-[0.1em] text-ember hover:text-ember-soft underline underline-offset-4"
            >
              Réessayer
            </button>
          </div>
        ) : firstLoad ? (
          <Skeleton kana={tab === "hiragana" || tab === "katakana"} />
        ) : counts[tab] === 0 ? (
          <div className="border border-line px-4 py-16 text-center">
            <div className="text-line-bright mb-3 grid place-items-center">
              <IconStar className="size-10" />
            </div>
            <p className="mono text-xs text-fog uppercase tracking-[0.12em] mb-2">
              Aucun favori
            </p>
            <p className="text-sm text-fog">{current.hint}</p>
          </div>
        ) : (
          <>
            <div
              aria-busy={page.loading}
              className={"transition-opacity " + (page.loading ? "opacity-50" : "")}
            >
              {data.kind === "word" ? (
                <div className="border border-line divide-y divide-line">
                  {data.items.map((w) => (
                    <WordRow key={w.id} word={w} onOpen={() => onOpenWord(w.id)} />
                  ))}
                </div>
              ) : data.kind === "kanji" ? (
                <div className="border border-line divide-y divide-line">
                  {data.items.map((k) => (
                    <KanjiRow key={k.id} kanji={k} onOpen={() => onOpenKanji(k.id)} />
                  ))}
                </div>
              ) : data.kind === "sentence" ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {data.items.map((s) => (
                    <SentenceCard key={s.id} sentence={s} onOpen={() => onOpenSentence(s.id)} />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2 max-w-3xl">
                  {data.items.map((k) => (
                    <KanaCell key={k.id} script={data.kind} kana={k} />
                  ))}
                </div>
              )}
            </div>

            <Pagination
              className="mt-5"
              page={pagination.page}
              pageCount={pagination.pageCount}
              onChange={goToPage}
              start={pagination.start}
              end={pagination.end}
              total={pagination.total}
              unit={current.unit}
            />
          </>
        )}
      </div>
    </div>
  )
}

/** Barre d'onglets : clic, ou flèches gauche / droite une fois le focus dessus. */
function FavoriteTabs({
  id,
  panelId,
  active,
  counts,
  onChange,
}: {
  id: string
  panelId: string
  active: FavoriteKind
  /** `null` tant que les favoris ne sont pas chargés : compteurs masqués. */
  counts: Record<FavoriteKind, number> | null
  onChange: (tab: FavoriteKind) => void
}) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
    e.preventDefault()
    const step = e.key === "ArrowRight" ? 1 : -1
    const index = FAVORITE_TABS.findIndex((t) => t.key === active)
    const next = FAVORITE_TABS[(index + step + FAVORITE_TABS.length) % FAVORITE_TABS.length]
    onChange(next.key)
    document.getElementById(`${id}-${next.key}`)?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label="Types de favoris"
      onKeyDown={onKeyDown}
      className="flex flex-wrap gap-1 border-b border-line mb-6"
    >
      {FAVORITE_TABS.map((t) => {
        const on = active === t.key
        return (
          <button
            key={t.key}
            id={`${id}-${t.key}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={panelId}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.key)}
            className={
              "flex items-center gap-2 px-4 py-3 border-b-2 -mb-px transition-colors " +
              (on
                ? "border-ember text-ember"
                : "border-transparent text-fog hover:text-chalk")
            }
          >
            <span className="mono text-xs uppercase tracking-[0.08em]">{t.label}</span>
            <span className="jp text-[10px] text-fog hidden sm:inline">{t.jp}</span>
            {counts && (
              <span className="num text-[10px] min-w-5 h-5 px-1 grid place-items-center border border-line rounded-full leading-none">
                {counts[t.key]}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

function Skeleton({ kana }: { kana: boolean }) {
  if (kana) {
    return (
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2 max-w-3xl">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="aspect-square border border-line bg-panel animate-pulse" />
        ))}
      </div>
    )
  }
  return (
    <div className="border border-line divide-y divide-line">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="px-4 py-4 flex items-center gap-4">
          <div className="h-7 w-24 bg-panel animate-pulse" />
          <div className="h-4 flex-1 max-w-xs bg-panel animate-pulse" />
        </div>
      ))}
    </div>
  )
}
