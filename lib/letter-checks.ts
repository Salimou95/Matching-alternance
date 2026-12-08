// Score de la lettre : une partie vérifiée par le code (critères objectifs),
// une partie notée par l'IA (qualité). Aucun appel à l'IA dans ce fichier.

import type { LetterReview, Offer } from "./schemas";
import { normalize } from "./scoring";

// Points maximum de chaque partie (total = 100). Modifiables ici.
export const LETTER_WEIGHTS = {
  checks: 40, // critères objectifs vérifiés par le code
  quality: 60, // qualité notée par l'IA (4 critères sur 5)
} as const;

export const WORDS_MIN = 200;
export const WORDS_MAX = 450;

export type LetterCheck = {
  label: string;
  ratio: number | null; // 0 à 1, null = critère ignoré (information absente de l'offre)
  detail: string;
};

export type LetterScore = {
  score: number; // 0 à 100
  checksPoints: number;
  qualityPoints: number;
  checks: LetterCheck[];
};

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

// Détection par mots-clés, volontairement simple : la compétence est citée telle quelle,
// ou au moins la moitié de ses mots significatifs (5 lettres ou plus) apparaissent.
// Ex. « rédaction de newsletters » est reconnue dans « rédiger nos newsletters ».
export function mentionsSkill(letter: string, skill: string): boolean {
  const text = normalize(letter);
  const target = normalize(skill);
  if (text.includes(target)) return true;
  const words = target.split(/[^\p{L}\p{N}+#.]+/u).filter((w) => w.length >= 5);
  if (words.length === 0) return false;
  return words.filter((w) => text.includes(w)).length / words.length >= 0.5;
}

export function checkLetter(letter: string, offer: Offer): LetterCheck[] {
  const text = normalize(letter);
  const checks: LetterCheck[] = [];

  // 1. L'entreprise est nommée
  const company = offer.company.trim();
  checks.push(
    company
      ? {
          label: "Entreprise nommée",
          ratio: text.includes(normalize(company)) ? 1 : 0,
          detail: text.includes(normalize(company)) ? `« ${company} » est cité` : `« ${company} » n'est pas cité`,
        }
      : { label: "Entreprise nommée", ratio: null, detail: "Nom de l'entreprise absent de l'offre" }
  );

  // 2. Les compétences obligatoires sont citées
  const skills = offer.requiredSkills;
  if (skills.length === 0) {
    checks.push({ label: "Compétences de l'offre citées", ratio: null, detail: "Aucune compétence dans l'offre" });
  } else {
    const found = skills.filter((s) => mentionsSkill(letter, s));
    const missing = skills.filter((s) => !found.includes(s));
    checks.push({
      label: "Compétences de l'offre citées",
      ratio: found.length / skills.length,
      detail:
        `${found.length} / ${skills.length} citées` +
        (missing.length > 0 ? ` (absentes : ${missing.join(", ")})` : ""),
    });
  }

  // 3. L'alternance est mentionnée
  const alternance = /alternan|apprenti|professionnalisation|semaines? (en|a l'|a l)/.test(text);
  checks.push({
    label: "Alternance mentionnée",
    ratio: alternance ? 1 : 0,
    detail: alternance ? "La lettre parle de l'alternance" : "La lettre ne dit pas que tu cherches une alternance",
  });

  // 4. Longueur raisonnable : pleine note dans la fourchette, moitié si on en est proche
  const words = countWords(letter);
  const inRange = words >= WORDS_MIN && words <= WORDS_MAX;
  const close = words >= WORDS_MIN * 0.75 && words <= WORDS_MAX * 1.25;
  checks.push({
    label: "Longueur",
    ratio: inRange ? 1 : close ? 0.5 : 0,
    detail: `${words} mots (conseillé : ${WORDS_MIN} à ${WORDS_MAX})`,
  });

  return checks;
}

// Note de l'IA ramenée entre 0 et 5, au cas où le modèle sortirait de la grille.
export const clampRating = (n: number) => Math.min(5, Math.max(0, Math.round(n)));

export function computeLetterScore(checks: LetterCheck[], review: LetterReview): LetterScore {
  // Critères ignorés retirés du calcul, comme pour le matching.
  const known = checks.filter((c) => c.ratio !== null);
  const checksRatio = known.length === 0 ? 1 : known.reduce((sum, c) => sum + (c.ratio ?? 0), 0) / known.length;
  const checksPoints = Math.round(checksRatio * LETTER_WEIGHTS.checks * 10) / 10;

  const ratings = Object.values(review.ratings).map((r) => clampRating(r.score));
  const qualityRatio = ratings.reduce((sum, n) => sum + n, 0) / (ratings.length * 5);
  const qualityPoints = Math.round(qualityRatio * LETTER_WEIGHTS.quality * 10) / 10;

  return { score: Math.round(checksPoints + qualityPoints), checksPoints, qualityPoints, checks };
}

export function describeChecks(checks: LetterCheck[]): string {
  return checks
    .map((c) => `- ${c.label} : ${c.ratio === null ? "non évalué" : c.ratio === 1 ? "OK" : c.ratio === 0 ? "non" : "partiel"} (${c.detail})`)
    .join("\n");
}

