// Calcul déterministe du score : aucune IA ici, le même CV et la même offre
// donnent toujours le même score. L'IA fournit seulement la vérification des
// compétences (étape A) ; ce fichier en tire un score explicable.

import { educationLevels, type CV, type Offer, type SkillCheck } from "./schemas";

// Points maximum de chaque partie (total = 100). Modifiables ici.
export const WEIGHTS = {
  required: 60, // compétences obligatoires
  niceToHave: 15, // compétences « un plus »
  practical: 25, // contrat, ville, niveau d'études
} as const;

export type SkillResult = {
  skill: string;
  kind: "required" | "niceToHave";
  covered: boolean;
  evidence: string | null;
};

export type PracticalCriterion = {
  label: string;
  ok: boolean | null; // null = information manquante, critère ignoré
  detail: string;
};

export type ScorePart = {
  label: string;
  weight: number; // points prévus
  ratio: number | null; // part remplie (0 à 1), null = partie ignorée
  points: number | null; // points obtenus après redistribution
  detail: string;
};

export type ScoreBreakdown = {
  score: number; // 0 à 100, arrondi
  enoughData: boolean; // false si aucune partie n'a pu être évaluée
  parts: ScorePart[];
  skills: SkillResult[];
  practical: PracticalCriterion[];
};

// Minuscules, sans accents ni espaces superflus : « Île-de-France » ≈ « ile-de-france ».
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

// Associe chaque compétence de l'offre à la réponse de l'IA.
// Compétence oubliée par l'IA, ou « couverte » sans preuve → non couverte.
export function alignSkills(
  offerSkills: string[],
  kind: SkillResult["kind"],
  checks: SkillCheck[]
): SkillResult[] {
  return offerSkills.map((skill) => {
    const check = checks.find((c) => normalize(c.skill) === normalize(skill));
    const evidence = check?.evidence?.trim() || null;
    return { skill, kind, covered: Boolean(check?.covered && evidence), evidence: check?.covered ? evidence : null };
  });
}

function contractCriterion(offer: Offer): PracticalCriterion {
  if (offer.contract === "inconnu") {
    return { label: "Contrat", ok: null, detail: "Type de contrat non précisé dans l'offre" };
  }
  const ok = offer.contract === "alternance";
  return { label: "Contrat", ok, detail: ok ? "C'est bien une alternance" : `L'offre est un contrat « ${offer.contract} »` };
}

function cityCriterion(cv: CV, offer: Offer): PracticalCriterion {
  if (offer.remote === "total") {
    return { label: "Ville", ok: true, detail: "Poste en télétravail total" };
  }
  if (offer.cities.length === 0) {
    return { label: "Ville", ok: null, detail: "Ville non précisée dans l'offre" };
  }
  if (cv.cities.length === 0) {
    return { label: "Ville", ok: null, detail: "Aucune ville souhaitée dans ton CV" };
  }
  // « Paris » correspond à « Paris 15e » et inversement.
  const match = offer.cities.find((oc) =>
    cv.cities.some((cc) => normalize(oc).includes(normalize(cc)) || normalize(cc).includes(normalize(oc)))
  );
  return match
    ? { label: "Ville", ok: true, detail: `Ville en commun : ${match}` }
    : { label: "Ville", ok: false, detail: `Offre à ${offer.cities.join(", ")}, tu cherches à ${cv.cities.join(", ")}` };
}

function levelCriterion(cv: CV, offer: Offer): PracticalCriterion {
  if (offer.educationLevel === "inconnu") {
    return { label: "Niveau d'études", ok: null, detail: "Niveau non précisé dans l'offre" };
  }
  if (cv.educationLevel === "inconnu") {
    return { label: "Niveau d'études", ok: null, detail: "Niveau non précisé dans ton CV" };
  }
  const rank = (level: (typeof educationLevels)[number]) => educationLevels.indexOf(level);
  const ok = rank(cv.educationLevel) >= rank(offer.educationLevel);
  return {
    label: "Niveau d'études",
    ok,
    detail: ok
      ? `Ton niveau (${cv.educationLevel}) correspond à celui demandé (${offer.educationLevel})`
      : `L'offre demande ${offer.educationLevel}, tu prépares ${cv.educationLevel}`,
  };
}

const ratioOf = (items: { covered: boolean }[]) =>
  items.length === 0 ? null : items.filter((i) => i.covered).length / items.length;

export function computeScore(cv: CV, offer: Offer, checks: SkillCheck[]): ScoreBreakdown {
  const required = alignSkills(offer.requiredSkills, "required", checks);
  const niceToHave = alignSkills(offer.niceToHaveSkills, "niceToHave", checks);
  const practical = [contractCriterion(offer), cityCriterion(cv, offer), levelCriterion(cv, offer)];

  const known = practical.filter((c) => c.ok !== null);
  const practicalRatio = known.length === 0 ? null : known.filter((c) => c.ok).length / known.length;

  const raw = [
    {
      label: "Compétences obligatoires",
      weight: WEIGHTS.required,
      ratio: ratioOf(required),
      detail: `${required.filter((s) => s.covered).length} / ${required.length} couvertes`,
    },
    {
      label: "Compétences « un plus »",
      weight: WEIGHTS.niceToHave,
      ratio: ratioOf(niceToHave),
      detail: `${niceToHave.filter((s) => s.covered).length} / ${niceToHave.length} couvertes`,
    },
    {
      label: "Critères pratiques",
      weight: WEIGHTS.practical,
      ratio: practicalRatio,
      detail: `${known.filter((c) => c.ok).length} / ${known.length} remplis`,
    },
  ];

  // Une partie sans information est ignorée : son poids est réparti sur les autres,
  // pour ne pas pénaliser l'étudiant à cause d'une offre incomplète.
  const availableWeight = raw.filter((p) => p.ratio !== null).reduce((sum, p) => sum + p.weight, 0);
  const scale = availableWeight === 0 ? 0 : 100 / availableWeight;

  const parts: ScorePart[] = raw.map((p) => ({
    ...p,
    points: p.ratio === null ? null : Math.round(p.ratio * p.weight * scale * 10) / 10,
    detail: p.ratio === null ? "Non évalué (information absente)" : p.detail,
  }));

  const score = Math.round(parts.reduce((sum, p) => sum + (p.points ?? 0), 0));

  return {
    score,
    enoughData: availableWeight > 0,
    parts,
    skills: [...required, ...niceToHave],
    practical,
  };
}

// Résumé texte du calcul, envoyé à l'IA pour l'étape C.
export function describeBreakdown(b: ScoreBreakdown): string {
  const lines = [`Score : ${b.score} / 100`];
  for (const p of b.parts) {
    lines.push(`- ${p.label} : ${p.points === null ? p.detail : `${p.points} pts (${p.detail})`}`);
  }
  for (const s of b.skills) {
    const kind = s.kind === "required" ? "obligatoire" : "un plus";
    lines.push(`- Compétence ${kind} « ${s.skill} » : ${s.covered ? `couverte (${s.evidence})` : "non couverte"}`);
  }
  for (const c of b.practical) {
    lines.push(`- ${c.label} : ${c.ok === null ? "inconnu" : c.ok ? "OK" : "non"} (${c.detail})`);
  }
  return lines.join("\n");
}
