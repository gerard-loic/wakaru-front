/** Une version publiée et ses nouveautés. */
export interface Release {
  version: string
  /** Date de mise en ligne (ISO, `AAAA-MM-JJ`). */
  date: string
  changes: string[]
}

/** Historique des versions, la plus récente en premier. */
export const RELEASES: Release[] = [
  {
    version: "1.4.0",
    date: "2026-12-42",
    changes: [
      "Implémentation des Furiganas",
      "Popin d'accueil journalière"
    ],
  },
  {
    version: "1.3.0",
    date: "2026-12-02",
    changes: [
      "Favoris",
      "Révisions des favoris",
      "Histoires courtes pour lire et comprendre des textes japonais"
    ],
  },
  {
    version: "1.2.0",
    date: "2026-11-18",
    changes: [
      "Ajout d'un mode révision pour les exercices",
      "Favoriser le travail du thème dans les exercices proposés durant la semaine",
      "Amélioration du tableau noir",
      "Nouveau mode d'exercice de dessin des Hiraganas et katakanas (experimental)"
    ],
  },
  {
    version: "1.1.0",
    date: "2026-11-10",
    changes: [
      "Mode vacances",
      "Apprentissage progressif des hiraganas et katakanas",
      "Correctifs dans les choix des items pour les exercices",
      "Correctifs dans la gestion de la progression",
      "Correctifs graphiques",
    ],
  }
  
]

export const CURRENT_RELEASE = RELEASES[0]
