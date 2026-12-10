"use server";

import { generateText, Output } from "ai";
import { model } from "@/lib/ai";
import { CV_PROMPT, EXPLAIN_PROMPT, LETTER_PROMPT, MATCH_PROMPT, OFFER_PROMPT } from "@/lib/prompts";
import {
  cvSchema,
  letterReviewSchema,
  matchExplanationSchema,
  offerSchema,
  skillCheckSchema,
  type CV,
  type LetterReview,
  type MatchExplanation,
  type Offer,
  type SkillCheck,
} from "@/lib/schemas";
import { computeScore, describeBreakdown, type ScoreBreakdown } from "@/lib/scoring";
import { checkLetter, computeLetterScore, describeChecks, type LetterScore } from "@/lib/letter-checks";

type Result<T> =
  | { ok: true; data: T; durationMs: number }
  | { ok: false; error: string };

const MIN_LENGTH = 50;
const MAX_LENGTH = 10_000;

// Renvoie un message d'erreur si le texte n'a pas une longueur acceptable.
function checkLength(text: string): string | null {
  if (text.length < MIN_LENGTH) return "Texte trop court.";
  if (text.length > MAX_LENGTH) return "Texte trop long (10 000 caractères max).";
  return null;
}

// Parcourt une erreur et ses causes (cause, lastError, errors) pour trouver la vraie raison.
function errorChain(e: unknown, depth = 0): Record<string, unknown>[] {
  if (!e || typeof e !== "object" || depth > 5) return [];
  const err = e as Record<string, unknown>;
  const nested = [err.cause, err.lastError, ...(Array.isArray(err.errors) ? err.errors : [])];
  return [err, ...nested.flatMap((n) => errorChain(n, depth + 1))];
}

// Message affiché à l'utilisateur : neutre, sans détail technique (modèle, serveur…).
// Le détail reste dans les logs du serveur (console.error) pour le développeur.
function aiErrorMessage(e: unknown, fallback: string): string {
  const unreachable = errorChain(e).some(
    (err) => err.code === "ECONNREFUSED" || String(err.message ?? "").includes("Cannot connect to API")
  );
  if (unreachable) {
    return "Le service d'analyse est indisponible pour le moment. Réessaie dans quelques instants.";
  }
  return fallback;
}

export async function extractOffer(text: string): Promise<Result<Offer>> {
  const trimmed = text.trim();
  const lengthError = checkLength(trimmed);
  if (lengthError) return { ok: false, error: lengthError };

  const start = Date.now();
  try {
    const { output } = await generateText({
      model,
      temperature: 0,
      maxRetries: 2,
      instructions: OFFER_PROMPT,
      prompt: `<offre>\n${trimmed}\n</offre>`,
      output: Output.object({ schema: offerSchema }),
    });

    if (!output.isJobOffer) {
      return { ok: false, error: "Ce texte ne semble pas être une offre d'emploi." };
    }

    return { ok: true, data: output, durationMs: Date.now() - start };
  } catch (e) {
    console.error("[extractOffer]", e);
    return { ok: false, error: aiErrorMessage(e, "Impossible d'analyser ce texte.") };
  }
}

export async function extractCV(text: string): Promise<Result<CV>> {
  const trimmed = text.trim();
  const lengthError = checkLength(trimmed);
  if (lengthError) return { ok: false, error: lengthError };

  const start = Date.now();
  try {
    const { output } = await generateText({
      model,
      temperature: 0,
      maxRetries: 2,
      instructions: CV_PROMPT,
      prompt: `<cv>\n${trimmed}\n</cv>`,
      output: Output.object({ schema: cvSchema }),
    });

    if (!output.isCV) {
      return { ok: false, error: "Ce texte ne semble pas être un CV." };
    }

    return { ok: true, data: output, durationMs: Date.now() - start };
  } catch (e) {
    // On ne logue pas le texte du CV : il contient des données personnelles.
    console.error("[extractCV]", e);
    return { ok: false, error: aiErrorMessage(e, "Impossible d'analyser ce texte.") };
  }
}

// --- Matching ---

export type MatchResult = MatchExplanation & { score: number; breakdown: ScoreBreakdown };

// CV et offre envoyés au modèle, sans le champ technique isCV / isJobOffer.
const withoutKey = <T extends object>(obj: T, key: keyof T) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key));
const cvForPrompt = (cv: CV) => JSON.stringify(withoutKey(cv, "isCV"), null, 2);
const offerForPrompt = (offer: Offer) => JSON.stringify(withoutKey(offer, "isJobOffer"), null, 2);

export async function matchOffer(cvInput: CV, offerInput: Offer): Promise<Result<MatchResult>> {
  // Une server action est appelable par n'importe qui : on revalide les données reçues.
  const cvParsed = cvSchema.safeParse(cvInput);
  const offerParsed = offerSchema.safeParse(offerInput);
  if (!cvParsed.success || !offerParsed.success) {
    return { ok: false, error: "Données du CV ou de l'offre invalides." };
  }
  const cv = cvParsed.data;
  const offer = offerParsed.data;

  const start = Date.now();
  try {
    // Étape A : vérification des compétences par l'IA (sautée si l'offre n'en liste aucune).
    const skills = [...offer.requiredSkills, ...offer.niceToHaveSkills];
    let checks: SkillCheck[] = [];
    if (skills.length > 0) {
      const { output } = await generateText({
        model,
        temperature: 0,
        maxRetries: 2,
        instructions: MATCH_PROMPT,
        prompt: [
          `<competences>\n${JSON.stringify(skills)}\n</competences>`,
          `<cv>\n${cvForPrompt(cv)}\n</cv>`,
        ].join("\n"),
        output: Output.object({ schema: skillCheckSchema }),
      });
      checks = output.checks;
    }

    // Étape B : calcul du score par le code.
    const breakdown = computeScore(cv, offer, checks);

    // Étape C : explication par l'IA, à partir du calcul.
    const { output: explanation } = await generateText({
      model,
      temperature: 0.2,
      maxRetries: 2,
      instructions: EXPLAIN_PROMPT,
      prompt: [
        `<score>\n${describeBreakdown(breakdown)}\n</score>`,
        `<cv>\n${cvForPrompt(cv)}\n</cv>`,
        `<offre>\n${offerForPrompt(offer)}\n</offre>`,
      ].join("\n"),
      output: Output.object({ schema: matchExplanationSchema }),
    });

    return {
      ok: true,
      data: { ...explanation, score: breakdown.score, breakdown },
      durationMs: Date.now() - start,
    };
  } catch (e) {
    console.error("[matchOffer]", e);
    return { ok: false, error: aiErrorMessage(e, "Impossible d'analyser cette offre.") };
  }
}

// --- Lettre de motivation ---

export type LetterResult = LetterReview & LetterScore;

export async function reviewLetter(cvInput: CV, offerInput: Offer, letter: string): Promise<Result<LetterResult>> {
  const cvParsed = cvSchema.safeParse(cvInput);
  const offerParsed = offerSchema.safeParse(offerInput);
  if (!cvParsed.success || !offerParsed.success) {
    return { ok: false, error: "Données du CV ou de l'offre invalides." };
  }
  const cv = cvParsed.data;
  const offer = offerParsed.data;

  const trimmed = letter.trim();
  const lengthError = checkLength(trimmed);
  if (lengthError) return { ok: false, error: lengthError };

  const start = Date.now();
  try {
    // Partie 1 : critères objectifs vérifiés par le code.
    const checks = checkLetter(trimmed, offer);

    // Partie 2 : qualité notée par l'IA, qui connaît déjà les vérifications du code.
    const { output: review } = await generateText({
      model,
      temperature: 0.2,
      maxRetries: 2,
      instructions: LETTER_PROMPT,
      prompt: [
        `<verifications>\n${describeChecks(checks)}\n</verifications>`,
        `<offre>\n${offerForPrompt(offer)}\n</offre>`,
        `<cv>\n${cvForPrompt(cv)}\n</cv>`,
        `<lettre>\n${trimmed}\n</lettre>`,
      ].join("\n"),
      output: Output.object({ schema: letterReviewSchema }),
    });

    const score = computeLetterScore(checks, review);
    // Garde-fou : au maximum 2 reformulations, jamais la lettre entière.
    const suggestions = review.suggestions.slice(0, 2);

    return { ok: true, data: { ...review, suggestions, ...score }, durationMs: Date.now() - start };
  } catch (e) {
    // On ne logue pas la lettre : elle contient des données personnelles.
    console.error("[reviewLetter]", e);
    return { ok: false, error: aiErrorMessage(e, "Impossible d'analyser cette lettre.") };
  }
}
