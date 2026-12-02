import { useState } from "react"
import { IconStar } from "@/components/icons"
import { syloErrorMessage } from "@/lib/sylo"
import {
  setFavorite,
  useFavorites,
  type FavoriteKind,
} from "@/features/favorites/favoriteStore"

/**
 * Étoile d'ajout / retrait des favoris. `box` : bouton encadré (en-tête des
 * popins) ; `bare` : étoile seule, pour les cases de kana.
 */
export default function FavoriteButton({
  kind,
  id,
  variant = "box",
  className = "",
}: {
  kind: FavoriteKind
  id: number
  variant?: "box" | "bare"
  className?: string
}) {
  const { status, items } = useFavorites()
  const [error, setError] = useState<string | null>(null)
  const favorite = items.some((f) => f.kind === kind && f.id === id)
  const ready = status === "ready"

  const toggle = () => {
    setError(null)
    setFavorite(kind, id, !favorite).catch((err) => setError(syloErrorMessage(err)))
  }

  const label = favorite ? "Retirer des favoris" : "Ajouter aux favoris"
  const title = error
    ? `Favori non enregistré : ${error}`
    : status === "error"
      ? "Favoris indisponibles"
      : label

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!ready}
      aria-pressed={favorite}
      aria-label={label}
      title={title}
      className={
        "grid place-items-center transition-colors disabled:opacity-40 disabled:cursor-default " +
        (variant === "box" ? "size-8 border " : "size-6 ") +
        (error
          ? "border-ember text-ember"
          : favorite
            ? "border-ember/60 text-ember hover:text-ember-soft"
            : variant === "box"
              ? "border-line text-fog hover:border-ember hover:text-ember"
              : "text-fog hover:text-ember focus-visible:text-ember") +
        " " +
        className
      }
    >
      <IconStar filled={favorite} className="size-4" />
      {error && (
        <span role="alert" className="sr-only">
          Favori non enregistré : {error}
        </span>
      )}
    </button>
  )
}
