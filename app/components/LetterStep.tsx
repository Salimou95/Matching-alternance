"use client";

import { useState, useTransition } from "react";
import { reviewLetter, type LetterResult } from "../actions";
import { LETTER_WEIGHTS, clampRating } from "@/lib/letter-checks";
import type { CV } from "@/lib/schemas";
import type { SavedOffer } from "./OffersStep";
import { formatDuration } from "./form-utils";

const ratingLabels = {
  hook: "Accroche",
  personalization: "Personnalisation",
  clarity: "Clarté et structure",
  tone: "Ton",
} as const;

type Review = { offerId: string; result: LetterResult; durationMs: number };

export function LetterStep({ cv, offers }: { cv: CV | null; offers: SavedOffer[] }) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [letter, setLetter] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [previousScore, setPreviousScore] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!cv || offers.length === 0) {
    return (
      <p className="text-gray-500">
        Pour analyser ta lettre, ajoute d&apos;abord {!cv && "ton CV (onglet 1)"}
        {!cv && offers.length === 0 && " et "}
        {offers.length === 0 && "au moins une offre (onglet 2)"}.
      </p>
    );
  }

  // Offre choisie ; la première par défaut, ou si l'offre choisie a été supprimée.
  const selected = offers.find((o) => o.id === selectedId) ?? offers[0];

  const handleReview = () => {
    setError(null);
    startTransition(async () => {
      const res = await reviewLetter(cv, selected.offer, letter);
      if (res.ok) {
        // On garde le score précédent seulement s'il portait sur la même offre.
        setPreviousScore(review && review.offerId === selected.id ? review.result.score : null);
        setReview({ offerId: selected.id, result: res.data, durationMs: res.durationMs });
      } else {
        setError(res.error);
      }
    });
  };

  const shown = review && review.offerId === selected.id ? review : null;

  return (
    <section className="flex flex-col gap-4">
      <label>
        Offre visée
        <select
          className="border w-full p-2 rounded"
          value={selected.id}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setPreviousScore(null);
          }}
        >
          {offers.map(({ id, offer }) => (
            <option key={id} value={id}>
              {offer.title || "Sans titre"}
              {offer.company ? ` · ${offer.company}` : ""}
            </option>
          ))}
        </select>
      </label>

      <textarea
        value={letter}
        onChange={(e) => setLetter(e.target.value)}
        rows={14}
        className="border rounded p-2"
        placeholder="Collez votre lettre de motivation ici"
      />

      <button
        onClick={handleReview}
        disabled={pending}
        className="bg-black text-white p-2 rounded disabled:opacity-50"
      >
        {pending ? "Analyse en cours…" : shown ? "Réanalyser ma lettre" : "Analyser ma lettre"}
      </button>

      <p className="text-xs text-gray-500">
        L&apos;IA te donne des retours mais n&apos;écrit pas ta lettre à ta place. Ta lettre n&apos;est pas enregistrée.
      </p>

      {error && <p className="text-red-700">{error}</p>}

      {shown && <LetterCard review={shown} previousScore={previousScore} />}
    </section>
  );
}

function LetterCard({ review, previousScore }: { review: Review; previousScore: number | null }) {
  const { result, durationMs } = review;
  return (
    <div className="border rounded p-4 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="text-3xl font-bold">{result.score}</span>
        <span className="text-gray-500">/ 100</span>
        {previousScore !== null && (
          <span className={result.score >= previousScore ? "text-green-700" : "text-red-700"}>
            (avant : {previousScore} → maintenant : {result.score})
          </span>
        )}
        <div className="flex-1 h-2 bg-gray-200 rounded">
          <div className="h-2 bg-black rounded" style={{ width: `${result.score}%` }} />
        </div>
        <span className="text-xs text-gray-400">{formatDuration(durationMs)}</span>
      </div>
      <p className="text-xs text-gray-500">
        Indicateur pour t&apos;aider à progresser, pas une note officielle : un recruteur peut avoir un autre avis.
      </p>

      <p>{result.explanation}</p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <h4 className="font-semibold text-green-800">Ce qui fonctionne</h4>
          <ul className="list-disc pl-5 text-sm">
            {result.strengths.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-blue-800">À retravailler</h4>
          <ul className="list-disc pl-5 text-sm">
            {result.improvements.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      </div>

      {result.missingPoints.length > 0 && (
        <div>
          <h4 className="font-semibold">Atouts de ton CV que tu pourrais citer</h4>
          <ul className="list-disc pl-5 text-sm">
            {result.missingPoints.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      )}

      {result.suggestions.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="font-semibold">Pistes de reformulation</h4>
          {result.suggestions.map((s, i) => (
            <div key={i} className="text-sm border-l-4 pl-3">
              <p className="text-gray-500 line-through">{s.original}</p>
              <p>{s.suggestion}</p>
            </div>
          ))}
        </div>
      )}

      <details className="text-sm">
        <summary className="cursor-pointer text-gray-600">Détail du calcul</summary>
        <div className="mt-2 flex flex-col gap-3">
          <div>
            <p className="font-medium">
              Critères vérifiés automatiquement : {result.checksPoints} / {LETTER_WEIGHTS.checks} pts
            </p>
            <ul>
              {result.checks.map((c) => (
                <li key={c.label}>
                  {c.ratio === null ? "➖" : c.ratio === 1 ? "✅" : c.ratio === 0 ? "❌" : "🟡"} {c.label}
                  <span className="text-gray-500"> : {c.detail}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-gray-500">
              Détection par mots-clés : une compétence formulée autrement peut ne pas être reconnue.
            </p>
          </div>
          <div>
            <p className="font-medium">
              Qualité évaluée par l&apos;IA : {result.qualityPoints} / {LETTER_WEIGHTS.quality} pts
            </p>
            <ul>
              {(Object.keys(ratingLabels) as (keyof typeof ratingLabels)[]).map((key) => (
                <li key={key}>
                  {ratingLabels[key]} : {clampRating(result.ratings[key].score)} / 5
                  <span className="text-gray-500"> : {result.ratings[key].comment}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </div>
  );
}
