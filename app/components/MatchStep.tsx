"use client";

import { useState } from "react";
import { matchOffer, type MatchResult } from "../actions";
import type { CV } from "@/lib/schemas";
import type { SavedOffer } from "./OffersStep";
import { formatDuration } from "./form-utils";

type Analysis =
  | { status: "ok"; result: MatchResult; durationMs: number; snapshot: string }
  | { status: "error"; error: string; snapshot: string };

// Photographie du CV et de l'offre au moment de l'analyse, pour détecter une modification ultérieure.
const snapshotOf = (cv: CV, offer: SavedOffer) => JSON.stringify([cv, offer.offer]);

export function MatchStep({ cv, offers }: { cv: CV | null; offers: SavedOffer[] }) {
  const [analyses, setAnalyses] = useState<Record<string, Analysis>>({});
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const running = progress !== null;

  if (!cv || offers.length === 0) {
    return (
      <p className="text-gray-500">
        Pour calculer la correspondance, ajoute d&apos;abord {!cv && "ton CV (onglet 1)"}
        {!cv && offers.length === 0 && " et "}
        {offers.length === 0 && "au moins une offre (onglet 2)"}.
      </p>
    );
  }

  // Analyse les offres une par une (Ollama traite les requêtes l'une après l'autre).
  const runAll = async () => {
    setAnalyses({});
    setProgress({ done: 0, total: offers.length });
    for (const [i, saved] of offers.entries()) {
      const snapshot = snapshotOf(cv, saved);
      const res = await matchOffer(cv, saved.offer);
      const analysis: Analysis = res.ok
        ? { status: "ok", result: res.data, durationMs: res.durationMs, snapshot }
        : { status: "error", error: res.error, snapshot };
      setAnalyses((a) => ({ ...a, [saved.id]: analysis }));
      setProgress({ done: i + 1, total: offers.length });
    }
    setProgress(null);
  };

  // Offres analysées, triées par score décroissant ; les erreurs à la fin.
  const rows = offers
    .filter((o) => analyses[o.id])
    .map((o) => ({ saved: o, analysis: analyses[o.id] }))
    .sort((a, b) => scoreOf(b.analysis) - scoreOf(a.analysis));

  const stale = rows.some(({ saved, analysis }) => analysis.snapshot !== snapshotOf(cv, saved));
  const notAnalyzed = offers.length - rows.length;

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm bg-amber-50 border border-amber-200 rounded p-3 text-amber-900">
        Le score est un <strong>indicateur pour t&apos;orienter, pas un verdict</strong>. Il ne mesure
        que ce qui est écrit dans ton CV et dans l&apos;offre : une compétence absente de ton CV n&apos;est
        pas forcément une compétence que tu n&apos;as pas.
      </p>

      <button
        onClick={runAll}
        disabled={running}
        className="bg-black text-white p-2 rounded disabled:opacity-50"
      >
        {running
          ? `Analyse en cours… ${progress.done} / ${progress.total}`
          : `Analyser ${offers.length > 1 ? `mes ${offers.length} offres` : "mon offre"}`}
      </button>

      {running && (
        <div className="h-2 bg-gray-200 rounded">
          <div
            className="h-2 bg-black rounded transition-all"
            style={{ width: `${(progress.done / progress.total) * 100}%` }}
          />
        </div>
      )}

      {!running && (stale || (rows.length > 0 && notAnalyzed > 0)) && (
        <p className="text-sm text-amber-700">
          Ton CV ou tes offres ont changé depuis la dernière analyse : relance-la pour mettre les scores à jour.
        </p>
      )}

      <ul className="flex flex-col gap-4">
        {rows.map(({ saved, analysis }) => (
          <li key={saved.id} className="border rounded p-4 flex flex-col gap-3">
            <h3 className="font-semibold">
              {saved.offer.title || "Sans titre"}
              {saved.offer.company && <span className="text-gray-500 font-normal"> · {saved.offer.company}</span>}
            </h3>
            {analysis.status === "error" ? (
              <p className="text-red-700">{analysis.error}</p>
            ) : (
              <MatchCard result={analysis.result} durationMs={analysis.durationMs} offer={saved.offer} cv={cv} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const scoreOf = (a: Analysis) => (a.status === "ok" ? a.result.score : -1);

function MatchCard({
  result,
  durationMs,
  offer,
  cv,
}: {
  result: MatchResult;
  durationMs: number;
  offer: SavedOffer["offer"];
  cv: CV;
}) {
  const { breakdown } = result;
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="text-3xl font-bold">{breakdown.enoughData ? result.score : "—"}</span>
        <span className="text-gray-500">/ 100</span>
        <div className="flex-1 h-2 bg-gray-200 rounded">
          <div className="h-2 bg-black rounded" style={{ width: `${result.score}%` }} />
        </div>
        <span className="text-xs text-gray-400">{formatDuration(durationMs)}</span>
      </div>
      {!breakdown.enoughData && (
        <p className="text-sm text-amber-700">L&apos;offre ne contient pas assez d&apos;informations pour calculer un score.</p>
      )}

      <p>{result.explanation}</p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <h4 className="font-semibold text-green-800">Tes points forts</h4>
          <ul className="list-disc pl-5 text-sm">
            {result.strengths.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-blue-800">Pistes de progression</h4>
          <ul className="list-disc pl-5 text-sm">
            {result.gaps.map((g, i) => <li key={i}>{g}</li>)}
          </ul>
        </div>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-gray-600">Détail du calcul</summary>
        <div className="mt-2 flex flex-col gap-3">
          <table className="w-full">
            <tbody>
              {breakdown.parts.map((p) => (
                <tr key={p.label} className="border-b">
                  <td className="py-1">{p.label}</td>
                  <td className="py-1 text-gray-500">{p.detail}</td>
                  <td className="py-1 text-right">
                    {p.points === null ? "—" : `${p.points} pts`}
                    <span className="text-gray-400"> (prévu : {p.weight})</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-gray-500">
            Une partie sans information dans l&apos;offre est ignorée et ses points sont répartis sur les autres.
          </p>

          <ul className="flex flex-col gap-1">
            {breakdown.skills.map((s) => (
              <li key={`${s.kind}-${s.skill}`}>
                {s.covered ? "✅" : "❌"} {s.skill}
                <span className="text-gray-400"> ({s.kind === "required" ? "obligatoire" : "un plus"})</span>
                {s.evidence && <span className="text-gray-500"> : {s.evidence}</span>}
              </li>
            ))}
            {breakdown.practical.map((c) => (
              <li key={c.label}>
                {c.ok === null ? "➖" : c.ok ? "✅" : "❌"} {c.label}
                <span className="text-gray-500"> : {c.detail}</span>
              </li>
            ))}
          </ul>

          <p className="text-gray-600">
            Non comptés dans le score, à comparer toi-même :<br />
            Rythme : offre « {offer.rhythm ?? "non précisé"} » / toi « {cv.rhythm ?? "non précisé"} »<br />
            Début : offre « {offer.startDate ?? "non précisé"} » / toi « {cv.startDate ?? "non précisé"} »
          </p>
        </div>
      </details>
    </>
  );
}
