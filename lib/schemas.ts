import { z } from "zod";

// Les .describe() sont envoyés au modèle : ce sont des instructions par champ.

export const educationLevels = ["bac", "bac+2", "bac+3", "bac+5", "inconnu"] as const;
export const contractTypes = ["alternance", "stage", "CDI", "CDD", "freelance", "inconnu"] as const;
export const remoteModes = ["aucun", "partiel", "total", "inconnu"] as const;

export const offerSchema = z.object({
  isJobOffer: z
    .boolean()
    .describe("false si le texte n'est pas une offre d'emploi, de stage ou d'alternance"),
  title: z.string().describe("Intitulé du poste, tel qu'écrit dans l'offre"),
  company: z.string().describe("Nom de l'entreprise, chaîne vide si absent"),
  cities: z
    .array(z.string())
    .describe("Villes où se situe le poste. Liste vide si non précisé. Plusieurs villes si l'offre en cite plusieurs"),
  contract: z
    .enum(contractTypes)
    .describe("Type de contrat. Apprentissage et contrat de professionnalisation = alternance. Permanent = CDI"),
  remote: z.enum(remoteModes).describe("Télétravail possible"),
  requiredSkills: z
    .array(z.string())
    .describe(
      "Compétences métier demandées : savoir-faire concrets, un mot-clé court par élément. " +
        "Si l'offre liste des missions, déduis-en les savoir-faire. " +
        "Ni qualités personnelles, ni diplôme, ni niveau d'études"
    ),
  niceToHaveSkills: z
    .array(z.string())
    .describe("Compétences métier présentées comme un plus, un atout ou optionnelles. Liste vide si aucune"),
  softSkills: z
    .array(z.string())
    .describe("Qualités personnelles demandées (ex. créatif, organisé, aisance à l'écrit). Liste vide si aucune"),
  educationLevel: z
    .enum(educationLevels)
    .describe("Niveau d'études préparé attendu pour l'alternant (bac+3 = licence/bachelor, bac+5 = master/ingénieur)"),
  rhythm: z
    .string()
    .nullable()
    .describe(
      "Rythme d'alternance entre entreprise et école, même si le mot « rythme » n'apparaît pas. " +
        "Ex. « 3 semaines en entreprise et 1 semaine à l'école », « 2 jours école / 3 jours entreprise ». " +
        "null seulement si l'offre n'en parle pas du tout"
    ),
  startDate: z.string().nullable().describe("Date de début du contrat, telle qu'écrite. null si absente"),
});

export type Offer = z.infer<typeof offerSchema>;

// Volontairement absents (AI Act / RGPD) : âge, date de naissance, genre, photo,
// nationalité, situation familiale, adresse, téléphone, email. Ils n'ont pas à
// influencer le matching.
export const cvSchema = z.object({
  isCV: z.boolean().describe("false si le texte n'est pas un CV"),
  targetTitle: z
    .string()
    .nullable()
    .describe("Poste ou domaine visé par le candidat (ex. « alternance en marketing digital »). null si absent"),
  educationLevel: z
    .enum(educationLevels)
    .describe("Niveau du diplôme en cours de préparation (bac+3 = licence/bachelor, bac+5 = master/ingénieur)"),
  currentDegree: z
    .string()
    .nullable()
    .describe("Intitulé du diplôme en cours de préparation et école. null si absent"),
  skills: z
    .array(z.string())
    .describe(
      "Compétences métier : savoir-faire concrets, un mot-clé court par élément. " +
        "Inclut celles qu'on peut déduire des expériences et projets. " +
        "Ni qualités personnelles, ni diplôme, ni langues"
    ),
  softSkills: z
    .array(z.string())
    .describe("Qualités personnelles (ex. rigueur, créativité, travail en équipe). Liste vide si aucune"),
  experiences: z
    .array(
      z.object({
        title: z.string().describe("Intitulé du poste, stage ou projet"),
        company: z.string().describe("Entreprise, association ou contexte (ex. « projet personnel »)"),
        description: z.string().describe("Ce qui a été fait, en une ou deux phrases"),
      })
    )
    .describe("Expériences : stages, jobs, alternances, projets. Liste vide si aucune"),
  languages: z
    .array(z.string())
    .describe("Langues avec niveau si indiqué (ex. « anglais B2 »). Liste vide si aucune"),
  cities: z
    .array(z.string())
    .describe("Villes ou zones où le candidat souhaite travailler. Liste vide si non précisé"),
  rhythm: z
    .string()
    .nullable()
    .describe("Rythme d'alternance proposé par l'école ou souhaité (ex. « 3 semaines / 1 semaine »). null si absent"),
  startDate: z.string().nullable().describe("Date de disponibilité ou de début souhaitée. null si absente"),
});

export type CV = z.infer<typeof cvSchema>;

// --- Matching ---

// Étape A : l'IA dit, compétence par compétence, si le CV la couvre (avec une preuve).
export const skillCheckSchema = z.object({
  checks: z
    .array(
      z.object({
        skill: z.string().describe("La compétence, recopiée exactement depuis la liste <competences>"),
        covered: z.boolean().describe("true seulement si le CV montre cette compétence ou une compétence équivalente"),
        evidence: z
          .string()
          .nullable()
          .describe("Élément précis du CV qui le prouve (expérience, projet, formation, compétence listée). null si non couverte"),
      })
    )
    .describe("Une entrée par compétence de la liste, dans le même ordre"),
});

export type SkillCheck = z.infer<typeof skillCheckSchema>["checks"][number];

// Étape C : l'IA explique le score calculé par le code.
export const matchExplanationSchema = z.object({
  strengths: z
    .array(z.string())
    .describe("2 à 4 points forts du candidat pour cette offre, chacun appuyé sur un élément du CV"),
  gaps: z
    .array(z.string())
    .describe("1 à 4 écarts formulés comme des pistes de progression concrètes et bienveillantes"),
  explanation: z
    .string()
    .describe("3 phrases maximum qui expliquent le score à l'étudiant, en le tutoyant"),
});

export type MatchExplanation = z.infer<typeof matchExplanationSchema>;

// --- Lettre de motivation ---

const ratingSchema = z.object({
  score: z.number().describe("Note entière de 0 à 5 selon la grille"),
  comment: z.string().describe("Une phrase qui justifie la note, en tutoyant l'étudiant"),
});

export const letterReviewSchema = z.object({
  ratings: z.object({
    hook: ratingSchema.describe("Accroche : le début donne-t-il envie de lire la suite ?"),
    personalization: ratingSchema.describe("Personnalisation : la lettre est-elle écrite pour cette entreprise et cette offre ?"),
    clarity: ratingSchema.describe("Clarté et structure : idées ordonnées, paragraphes, phrases lisibles"),
    tone: ratingSchema.describe("Ton : professionnel, motivé, sans excès de formules toutes faites"),
  }),
  strengths: z.array(z.string()).describe("2 à 3 points qui fonctionnent bien dans la lettre"),
  improvements: z
    .array(z.string())
    .describe("2 à 4 points à retravailler, formulés comme des actions concrètes"),
  missingPoints: z
    .array(z.string())
    .describe("Atouts du CV utiles pour cette offre que la lettre ne mentionne pas. Liste vide si aucun"),
  suggestions: z
    .array(
      z.object({
        original: z.string().describe("Phrase de la lettre, recopiée exactement"),
        suggestion: z.string().describe("Reformulation proposée pour cette seule phrase"),
      })
    )
    .describe("Au maximum 2 phrases de la lettre à reformuler. Jamais la lettre entière"),
  explanation: z.string().describe("3 phrases maximum qui résument l'avis, en tutoyant l'étudiant"),
});

export type LetterReview = z.infer<typeof letterReviewSchema>;
