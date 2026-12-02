import { useState } from "react"
import { BackBar } from "@/components/BackBar"
import { IconEye, IconEyeOff } from "@/components/icons"
import { paragraphs, type StoryEntry } from "@/features/stories/storyModel"

export default function StoryDetail({
  story,
  loading = false,
  error = null,
  onRetry,
  onBack,
}: {
  story: StoryEntry | null
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  onBack: () => void
}) {
  const [showTranslation, setShowTranslation] = useState(true)

  return (
    <div>
      <BackBar onBack={onBack} label="Histoires" />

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
      ) : !story ? (
        <div aria-busy={loading} className="space-y-4">
          <div className="h-12 w-2/3 border border-line bg-panel animate-pulse" />
          <div className="h-64 border border-line bg-panel animate-pulse" />
        </div>
      ) : (
        <article>
          <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5 mb-6">
            <div>
              <div className="jp text-fog text-sm mb-1">物語</div>
              <h1 className="display text-3xl sm:text-4xl font-800 tracking-tight leading-tight">
                {story.title}
              </h1>
              {story.summary && (
                <p className="text-sm text-chalk/80 mt-3 max-w-2xl">{story.summary}</p>
              )}
            </div>
            {story.translation && (
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                aria-pressed={showTranslation}
                className="flex items-center gap-2 border border-line px-3 py-2 mono text-[11px] uppercase tracking-[0.1em] text-fog hover:text-ember hover:border-ember transition-colors"
              >
                {showTranslation ? <IconEyeOff /> : <IconEye />}
                {showTranslation ? "Masquer la traduction" : "Afficher la traduction"}
              </button>
            )}
          </header>

          <div className={"grid gap-6 " + (showTranslation ? "lg:grid-cols-2" : "")}>
            <section aria-label="Texte japonais" className="border border-line bg-panel p-6">
              <h2 className="mono text-[11px] uppercase tracking-[0.14em] text-ember mb-4">
                日本語
              </h2>
              <div lang="ja" className="jp text-xl leading-loose space-y-4">
                {paragraphs(story.japanese).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>

            {showTranslation && story.translation && (
              <section aria-label="Traduction" className="border border-line bg-panel p-6">
                <h2 className="mono text-[11px] uppercase tracking-[0.14em] text-ember mb-4">
                  Traduction
                </h2>
                <div className="text-base text-chalk/90 leading-relaxed space-y-4">
                  {paragraphs(story.translation).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>
      )}
    </div>
  )
}
