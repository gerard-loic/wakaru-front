import type { CSSProperties } from "react"
// Pagode Chureito et mont Fuji en automne — Wikimedia Commons, domaine public (CC0).
import heroPhoto from "@/imports/welcome-fuji.jpg"
import { Modal } from "@/components/Modal"

/** Préfixe de la clé `localStorage` qui retient que la popin a été vue. */
const STORAGE_PREFIX = "wakaru.welcome.seen:"

/** Clé propre à l'utilisateur : plusieurs comptes peuvent partager un navigateur. */
function storageKey(email: string): string {
  return STORAGE_PREFIX + email.trim().toLowerCase()
}

/**
 * La popin de bienvenue a déjà été vue par cet utilisateur sur ce navigateur.
 * Si le stockage est inaccessible (navigation privée stricte…), on la
 * considère comme vue pour ne pas la réafficher à chaque chargement.
 */
export function hasSeenWelcome(email: string): boolean {
  try {
    return globalThis.localStorage.getItem(storageKey(email)) != null
  } catch {
    return true
  }
}

/** Retient que l'utilisateur a vu la popin de bienvenue. */
export function markWelcomeSeen(email: string): void {
  try {
    globalThis.localStorage.setItem(storageKey(email), new Date().toISOString())
  } catch {
    /* stockage indisponible : tant pis, rien de bloquant */
  }
}

/** Les trois piliers de la philosophie Wakaru. */
const PILLARS = [
  {
    jp: "分",
    meaning: "comprendre",
    title: "Comprendre, pas réciter",
    text: "D'où viennent les kanji d'un mot, pourquoi une phrase se construit ainsi : on cherche le sens avant la mémoire.",
  },
  {
    jp: "週",
    meaning: "semaine",
    title: "Un thème par semaine",
    text: "Du vocabulaire, des kanji, de la grammaire et des phrases, adaptés à ton niveau, à l'actualité et à la saison.",
  },
  {
    jp: "日",
    meaning: "jour",
    title: "Un peu chaque jour",
    text: "Ton programme du jour te guide pas à pas : la régularité compte bien plus que l'intensité.",
  },
]

/** Décalage d'animation d'apparition (désactivée si l'utilisateur réduit les animations). */
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` })

/**
 * Popin de bienvenue affichée une seule fois, à la première connexion :
 * philosophie de Wakaru et place de l'outil à côté d'un enseignant.
 */
export default function WelcomeModal({
  firstName,
  onClose,
}: {
  firstName?: string
  onClose: () => void
}) {
  const greeting = firstName ? `Bienvenue, ${firstName}` : "Bienvenue"
  return (
    <Modal
      bare
      size="lg"
      title={<h2>{greeting} sur Wakaru</h2>}
      onClose={onClose}
    >
      {/* Visuel : photo pleine largeur fondue dans le panneau. */}
      <div className="relative h-60 sm:h-80 overflow-hidden">
        <img
          src={heroPhoto}
          alt=""
          className="absolute inset-0 size-full object-cover object-[30%_60%] motion-safe:animate-hero-zoom"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/30 via-30% to-transparent to-70%" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/50 via-ink/10 via-50% to-transparent" />

        <div className="absolute left-5 right-5 bottom-5 sm:left-8 sm:bottom-7">
          <p
            className="jp text-4xl sm:text-6xl font-900 text-chalk drop-shadow-lg motion-safe:animate-rise"
            style={delay(150)}
          >
            ようこそ
          </p>
          <p
            aria-hidden
            className="mt-2 display text-2xl sm:text-4xl font-800 text-chalk drop-shadow-lg motion-safe:animate-rise"
            style={delay(300)}
          >
            {greeting} <span className="text-ember">!</span>
          </p>
        </div>
      </div>

      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        <p
          className="text-base text-fog leading-relaxed motion-safe:animate-rise"
          style={delay(450)}
        >
          <span className="jp text-chalk">分かる</span> (<em>wakaru</em>)
          signifie « comprendre ». C'est toute l'ambition de l'application :
          t'aider à <strong className="text-chalk">vraiment comprendre</strong>{" "}
          le japonais, à ton rythme.
        </p>
        <p
          className="mt-3 text-sm text-fog leading-relaxed motion-safe:animate-rise"
          style={delay(520)}
        >
          Wakaru est aussi une{" "}
          <strong className="text-chalk">expérimentation</strong> : explorer
          ce que l'intelligence artificielle peut apporter à la création de{" "}
          <strong className="text-chalk">
            contenus pédagogiques contextualisés
          </strong>
          , pensés pour ton niveau, l'actualité et le moment de l'année.
        </p>

        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {PILLARS.map((p, i) => (
            <li
              key={p.jp}
              className="group relative overflow-hidden bg-panel-2 border border-line p-4 transition-colors hover:border-ember/60 motion-safe:animate-rise"
              style={delay(600 + i * 120)}
            >
              <span
                aria-hidden
                className="jp pointer-events-none absolute -right-2 -bottom-6 text-8xl font-900 text-chalk/[0.04] transition-colors group-hover:text-ember/10"
              >
                {p.jp}
              </span>
              <div className="flex items-baseline gap-2">
                <span aria-hidden className="jp text-2xl font-700 text-ember">
                  {p.jp}
                </span>
                <span className="mono text-[10px] uppercase tracking-[0.2em] text-fog">
                  {p.meaning}
                </span>
              </div>
              <h3 className="mt-2 display text-sm font-700 text-chalk">
                {p.title}
              </h3>
              <p className="mt-1 text-xs text-fog leading-relaxed">{p.text}</p>
            </li>
          ))}
        </ul>

        <div
          className="mt-6 flex gap-4 border border-ember/30 bg-gradient-to-r from-ember/10 to-transparent p-4 sm:p-5 motion-safe:animate-rise"
          style={delay(1000)}
        >
          <span
            aria-hidden
            className="jp shrink-0 size-12 grid place-items-center bg-ember text-ink text-lg font-900"
          >
            先生
          </span>
          <div className="space-y-1.5">
            <h3 className="display text-sm font-700 text-chalk">
              Un complément à ton professeur, pas un remplaçant
            </h3>
            <p className="text-xs text-fog leading-relaxed">
              Rien ne remplace un enseignant : il corrige ta prononciation, te
              fait pratiquer l'oral et t'explique les nuances. Wakaru est ton{" "}
              <strong className="text-chalk">compagnon de révision</strong>{" "}
              pour consolider tes cours, découvrir de nouveaux contenus et
              garder le rythme entre deux leçons.
            </p>
          </div>
        </div>

        <div
          className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center gap-4 motion-safe:animate-rise"
          style={delay(1150)}
        >
          <p className="flex-1 text-[11px] text-fog/80 leading-relaxed">
            Les contenus sont générés par l'IA et peuvent contenir des
            imprécisions : signale-les via la page « Feedback ».
          </p>
          <button
            type="button"
            onClick={onClose}
            className="group shrink-0 flex items-center justify-center gap-3 px-6 py-3 bg-ember text-ink font-700 transition-colors hover:bg-ember-soft"
          >
            <span className="jp text-sm">はじめよう</span>
            <span className="text-sm">C'est parti</span>
            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </button>
        </div>
      </div>
    </Modal>
  )
}
