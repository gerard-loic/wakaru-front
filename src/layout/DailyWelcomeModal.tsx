import { useState, type CSSProperties } from "react"
// Visuel de repli quand le thème n'a pas d'image (ou n'est pas encore chargé).
import fallbackPhoto from "@/imports/welcome-fuji.jpg"
import { Modal } from "@/components/Modal"
import RunTaskButton from "@/components/RunTaskButton"
import { StatusPill } from "@/components/StatusPill"
import type { TrainingRequest } from "@/features/practice/training"
import {
  programDayIndexSince,
  type ProgramTask,
  type ProgramTaskRef,
} from "@/features/themes/themeProgram"
import { useLatestTheme } from "@/features/themes/useThemes"
import type { NavKey } from "@/layout/Sidebar"
import { CURRENT_RELEASE } from "@/lib/changelog"
import { japaneseDate, localDayKey, type DatePart } from "@/lib/japaneseDate"
import { PLAN_META, planKind } from "@/lib/plan"

/* ---------------------------------------------------------------------------
 * Affichage une fois par jour
 * ------------------------------------------------------------------------- */

/** Préfixe de la clé `localStorage` : jour (`AAAA-MM-JJ`) du dernier affichage. */
const STORAGE_PREFIX = "wakaru.daily.seen:"

/** Clé propre à l'utilisateur : plusieurs comptes peuvent partager un navigateur. */
function storageKey(email: string): string {
  return STORAGE_PREFIX + email.trim().toLowerCase()
}

/**
 * La popin du jour a déjà été vue aujourd'hui par cet utilisateur. Stockage
 * inaccessible : considérée comme vue, pour ne pas la réafficher à chaque
 * chargement.
 */
export function hasSeenDailyWelcome(email: string): boolean {
  try {
    return globalThis.localStorage.getItem(storageKey(email)) === localDayKey()
  } catch {
    return true
  }
}

/** Retient que l'utilisateur a vu la popin du jour (ou n'a pas à la voir aujourd'hui). */
export function markDailyWelcomeSeen(email: string): void {
  try {
    globalThis.localStorage.setItem(storageKey(email), localDayKey())
  } catch {
    /* stockage indisponible : rien de bloquant */
  }
}

/* ---------------------------------------------------------------------------
 * Textes tirés au hasard
 * ------------------------------------------------------------------------- */

/** Formules d'accueil (`{name}` : prénom, retiré s'il est inconnu). */
const GREETINGS = [
  "Bon retour{name} !",
  "Te revoilà{name} !",
  "Bienvenue pour cette nouvelle journée{name} !",
  "Une nouvelle page s'ouvre aujourd'hui{name} !",
  "Content de te retrouver{name} !",
  "On reprend là où on s'était arrêtés{name} ?",
]

/** Petits textes d'incitation, parfois accompagnés d'un proverbe japonais. */
const NUDGES: { jp?: string; text: string }[] = [
  {
    jp: "継続は力なり",
    text: "« La persévérance est une force. » Quelques minutes aujourd'hui valent mieux qu'une heure dans une semaine.",
  },
  {
    jp: "塵も積もれば山となる",
    text: "« La poussière accumulée finit par former une montagne. » Un mot, un kanji, une phrase : tout compte.",
  },
  {
    jp: "七転び八起き",
    text: "« Tomber sept fois, se relever huit. » Une erreur en exercice, c'est une leçon qui reste.",
  },
  {
    jp: "少しずつ",
    text: "Petit à petit. Pas besoin d'être parfait, juste d'être là : ta régularité fait ta progression.",
  },
  {
    text: "Ton cerveau consolide pendant la nuit ce que tu révises dans la journée : donne-lui de quoi travailler ce soir.",
  },
  {
    text: "Chaque kanji compris aujourd'hui en éclairera d'autres demain. C'est le moment d'en ajouter un à ta collection.",
  },
  {
    jp: "千里の道も一歩から",
    text: "« Un voyage de mille lieues commence par un pas. » Ton pas du jour t'attend juste en dessous.",
  },
]

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

/** Salutation japonaise selon le moment de la journée. */
function timeGreeting(date = new Date()): { jp: string; fr: string } {
  const hour = date.getHours()
  if (hour >= 5 && hour < 11) return { jp: "おはよう", fr: "bonjour (le matin)" }
  if (hour >= 11 && hour < 18) return { jp: "こんにちは", fr: "bonjour" }
  return { jp: "こんばんは", fr: "bonsoir" }
}

/* ---------------------------------------------------------------------------
 * Fonctionnalités mises en avant
 * ------------------------------------------------------------------------- */

const FEATURES: { key: NavKey; jp: string; label: string; text: string }[] = [
  { key: "vocab", jp: "単語", label: "Vocabulaire", text: "Les mots du thème, décortiqués kanji par kanji." },
  { key: "kanji", jp: "漢字", label: "Kanji", text: "Sens, lectures et mots qui les utilisent." },
  { key: "grammar", jp: "文法", label: "Grammaire", text: "Des règles expliquées, illustrées d'exemples." },
  { key: "sentences", jp: "例文", label: "Phrases", text: "Des phrases analysées mot à mot." },
  { key: "stories", jp: "物語", label: "Histoires", text: "De courts textes pour lire en contexte." },
  { key: "hiragana", jp: "かな", label: "Kana", text: "Hiragana et katakana, à lire et à tracer." },
  { key: "favorites", jp: "星", label: "Favoris", text: "Tes éléments mis de côté, à réviser." },
  { key: "blackboard", jp: "黒板", label: "Tableau noir", text: "Une ardoise pour t'exercer à l'écriture." },
]

/* ---------------------------------------------------------------------------
 * Popin
 * ------------------------------------------------------------------------- */

/** Décalage d'animation d'apparition (désactivée si l'utilisateur réduit les animations). */
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` })

/**
 * Popin d'accueil du jour, affichée une fois par jour (hors première
 * connexion) : salutation, date en japonais, mot d'encouragement, programme
 * du jour, nouveautés et raccourcis vers les fonctionnalités.
 */
export default function DailyWelcomeModal({
  firstName,
  onClose,
  onExercise,
  onTraining,
  onPractice,
  onNavigate,
}: {
  firstName?: string
  onClose: () => void
  /** Lance un exercice du programme (la popin est fermée avant). */
  onExercise: (id: number, task: ProgramTaskRef) => void
  /** Lance un entraînement du programme (la popin est fermée avant). */
  onTraining: (request: TrainingRequest, task: ProgramTaskRef) => void
  /** Ouvre l'entraînement libre (quand rien n'est prévu aujourd'hui). */
  onPractice: () => void
  /** Va sur une page de l'application. */
  onNavigate: (path: string) => void
}) {
  // Tirés une fois à l'ouverture : stables pendant la durée de la popin.
  const [{ greeting, nudge, hello, date }] = useState(() => ({
    greeting: pick(GREETINGS).replace("{name}", firstName ? `, ${firstName}` : ""),
    nudge: pick(NUDGES),
    hello: timeGreeting(),
    date: japaneseDate(),
  }))
  const [showChanges, setShowChanges] = useState(false)

  const theme = useLatestTheme()
  const tasks: ProgramTask[] | null = theme.data
    ? (theme.data.program[programDayIndexSince(theme.data.date)] ?? [])
    : null
  const pending = tasks?.filter((t) => !t.done) ?? []
  const runTask = (t: ProgramTask) =>
    t.kind === "exercise" ? onExercise(t.exerciseId, t.ref) : onTraining(t.request, t.ref)

  const image = theme.data?.image ?? (theme.loading ? null : fallbackPhoto)

  return (
    <Modal bare size="lg" title={<h2>{greeting}</h2>} onClose={onClose}>
      {/* Visuel : image du thème en cours, fondue dans le panneau. Le contenu
          reste dans le flux (pas de positionnement absolu) : rien ne se
          chevauche, quelle que soit la longueur des textes. */}
      <div className="relative min-h-60 sm:min-h-72 flex flex-col justify-between gap-6 overflow-hidden bg-panel-2 px-5 pt-5 pb-14 sm:px-8 sm:pt-6 sm:pb-16">
        {image && (
          <img
            src={image}
            alt=""
            className="absolute inset-0 size-full object-cover motion-safe:animate-hero-zoom"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/50 via-30% to-ink/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-ink/20 via-60% to-transparent" />

        <div className="relative pr-12 min-h-10 motion-safe:animate-rise" style={delay(100)}>
          {theme.data && (
            <>
              <span className="mono text-[10px] uppercase tracking-[0.18em] text-ember drop-shadow">
                Thème de la semaine
              </span>
              <button
                type="button"
                onClick={() => onNavigate(`/themes/${theme.data!.id}`)}
                className="group block mt-1 text-left text-sm font-600 text-chalk drop-shadow hover:text-ember transition-colors"
              >
                {theme.data.name}{" "}
                <span className="inline-block transition-transform group-hover:translate-x-1">
                  →
                </span>
              </button>
            </>
          )}
        </div>

        <div className="relative">
          <p
            className="jp text-3xl sm:text-5xl font-900 text-chalk drop-shadow-lg motion-safe:animate-rise"
            style={delay(200)}
            title={hello.fr}
          >
            {hello.jp}
          </p>
          <p
            aria-hidden
            className="mt-2 display text-xl sm:text-3xl font-800 text-chalk drop-shadow-lg text-balance motion-safe:animate-rise"
            style={delay(300)}
          >
            {greeting}
          </p>
        </div>
      </div>

      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        <div className="flex flex-col sm:flex-row gap-5 sm:gap-7 sm:items-center">
          {/* Date du jour façon calendrier à effeuiller (日めくり), qui
              déborde sur le visuel. */}
          <div
            className="relative z-10 -mt-10 self-start shrink-0 w-40 shadow-2xl shadow-ink/60 motion-safe:animate-rise"
            style={delay(400)}
          >
            <div className="bg-ember text-ink px-3 py-1.5 flex items-baseline justify-between">
              <span className="jp text-xs font-700">{date.era}</span>
              <span className="mono text-[10px] font-600">{date.year}</span>
            </div>
            <div className="bg-chalk text-ink text-center px-3 pt-2 pb-3">
              <div className="jp text-sm font-700 leading-[2.2]">
                <Ruby part={date.month} />
              </div>
              <div className="jp text-5xl font-900 leading-[1.5] -mt-1">
                <Ruby part={date.day} />
              </div>
              <div className="jp text-sm font-700 text-ember leading-[2.2] mt-1 border-t border-ink/15">
                <Ruby part={date.weekday} />
              </div>
            </div>
          </div>

          {/* Encouragement. */}
          <blockquote
            className="flex-1 border-l-2 border-ember pl-4 motion-safe:animate-rise"
            style={delay(500)}
          >
            {nudge.jp && (
              <p className="jp text-lg font-700 text-chalk">{nudge.jp}</p>
            )}
            <p className="mt-1 text-sm text-fog leading-relaxed">{nudge.text}</p>
          </blockquote>
        </div>

        {/* Programme du jour. */}
        <section className="mt-6 motion-safe:animate-rise" style={delay(600)}>
          <div className="flex items-center gap-3 mb-3">
            <h3 className="mono text-[11px] uppercase tracking-[0.14em] text-ember">
              Au programme aujourd'hui
            </h3>
            <div className="h-px flex-1 bg-line" />
            {tasks && tasks.length > 0 && (
              <span className="mono text-[10px] text-fog">
                {tasks.length - pending.length}/{tasks.length} fait
                {tasks.length - pending.length > 1 ? "s" : ""}
              </span>
            )}
          </div>

          {theme.error ? (
            <p className="mono text-xs text-fog">Programme indisponible.</p>
          ) : !tasks ? (
            <div aria-busy className="space-y-2">
              {Array.from({ length: 2 }, (_, i) => (
                <div key={i} className="h-14 border border-line bg-ink/40 animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="border border-line bg-ink/40 p-4 flex flex-wrap items-center gap-3">
              <p className="flex-1 min-w-48 text-sm text-fog">
                Rien de prévu aujourd'hui : profites-en pour un entraînement
                libre.
              </p>
              <RunTaskButton onClick={onPractice} />
            </div>
          ) : (
            <ul className="space-y-2">
              {tasks.map((t) => {
                const meta = PLAN_META[planKind(t)]
                return (
                  <li
                    key={`${t.ref.day}:${t.ref.index}`}
                    className="border border-line p-3 flex flex-wrap items-center gap-3 bg-ink/40"
                  >
                    <span
                      className="jp text-lg size-9 shrink-0 grid place-items-center border border-line text-ember"
                      title={meta.label}
                    >
                      {meta.glyph}
                    </span>
                    <div className="flex-1 min-w-32">
                      <div className="text-sm leading-snug">{t.name}</div>
                      <div className="mono text-[10px] text-fog">{meta.label}</div>
                    </div>
                    {t.done ? (
                      <StatusPill done />
                    ) : (
                      <RunTaskButton onClick={() => runTask(t)} />
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {tasks && tasks.length > 0 && pending.length === 0 && (
            <p className="mt-2 text-xs text-fog">
              Programme du jour bouclé, お疲れさま ! Tu peux continuer en
              explorant les contenus ci-dessous.
            </p>
          )}
        </section>

        {/* Fonctionnalités. */}
        <section className="mt-7 motion-safe:animate-rise" style={delay(700)}>
          <div className="flex items-center gap-3 mb-3">
            <h3 className="mono text-[11px] uppercase tracking-[0.14em] text-ember">
              Explorer Wakaru
            </h3>
            <div className="h-px flex-1 bg-line" />
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FEATURES.map((f) => (
              <li key={f.key}>
                <button
                  type="button"
                  onClick={() => onNavigate(`/${f.key}`)}
                  className="group relative overflow-hidden size-full text-left bg-panel-2 border border-line p-3 transition-colors hover:border-ember/60"
                >
                  <span
                    aria-hidden
                    className="jp pointer-events-none absolute -right-1 -bottom-4 text-6xl font-900 text-chalk/[0.04] transition-colors group-hover:text-ember/10"
                  >
                    {f.jp}
                  </span>
                  <span className="block jp text-xs text-ember">{f.jp}</span>
                  <span className="block display text-sm font-700 text-chalk group-hover:text-ember transition-colors">
                    {f.label}
                  </span>
                  <span className="block mt-0.5 text-[11px] text-fog leading-snug">
                    {f.text}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Nouveautés, dépliables sur place. */}
        <section className="mt-6 motion-safe:animate-rise" style={delay(800)}>
          <button
            type="button"
            onClick={() => setShowChanges((v) => !v)}
            aria-expanded={showChanges}
            className="mono text-xs uppercase tracking-[0.1em] text-ember hover:text-ember-soft underline underline-offset-4"
          >
            {showChanges ? "Masquer" : "Quoi de neuf ?"} · version{" "}
            {CURRENT_RELEASE.version}
          </button>
          {showChanges && (
            <ul className="mt-3 space-y-2 text-sm border border-line bg-ink/40 p-4">
              {CURRENT_RELEASE.changes.map((change) => (
                <li key={change} className="flex gap-3">
                  <span aria-hidden className="text-ember shrink-0">
                    ▸
                  </span>
                  <span>{change}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div
          className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3 motion-safe:animate-rise"
          style={delay(900)}
        >
          <button
            type="button"
            onClick={pending.length ? () => runTask(pending[0]) : onClose}
            className="group flex items-center justify-center gap-3 px-6 py-3 bg-ember text-ink font-700 transition-colors hover:bg-ember-soft"
          >
            <span className="jp text-sm">がんばろう</span>
            <span className="text-sm">
              {pending.length ? "Commencer le programme" : "C'est parti"}
            </span>
            <span className="transition-transform group-hover:translate-x-1">→</span>
          </button>
        </div>
      </div>
    </Modal>
  )
}

/** Texte japonais surmonté de sa lecture. */
function Ruby({ part }: { part: DatePart }) {
  return (
    <ruby>
      {part.text}
      <rt className="text-[10px] font-500 tracking-wide opacity-60">{part.reading}</rt>
    </ruby>
  )
}
