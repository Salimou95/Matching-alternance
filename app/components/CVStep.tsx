"use client";

import { useState, useTransition } from "react";
import { extractCV } from "../actions";
import type { CV } from "@/lib/schemas";
import { CVForm } from "./CVForm";
import { formatDuration } from "./form-utils";

export function CVStep({ cv, onChange }: { cv: CV | null; onChange: (cv: CV | null) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  // Change à chaque extraction : réinitialise les champs-listes (non contrôlés)
  const [extractionId, setExtractionId] = useState(0);
  const [pending, startTransition] = useTransition();

  const handleExtract = () => {
    if (cv && !confirmReplace()) return;
    setError(null);
    setDurationMs(null);
    startTransition(async () => {
      const result = await extractCV(text);
      if (result.ok) {
        onChange(result.data);
        setDurationMs(result.durationMs);
        setExtractionId((n) => n + 1);
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <section className="flex flex-col gap-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={12}
        className="border rounded p-2"
        placeholder="Collez le texte de votre CV ici"
      />

      <button
        onClick={handleExtract}
        disabled={pending}
        className="bg-black text-white p-2 rounded disabled:opacity-50"
      >
        {pending ? "Analyse en cours…" : cv ? "Réanalyser le CV" : "Extraire les informations"}
      </button>

      <p className="text-xs text-gray-500">
        Votre CV est analysé localement et n&apos;est pas enregistré. Les données personnelles
        (âge, adresse, contact, photo…) sont ignorées.
      </p>

      {error && <p className="text-red-700">{error}</p>}

      {cv && (
        <div className="border rounded p-4 flex flex-col gap-3">
          <p className="text-sm text-amber-700">
            Informations pré-remplies par une IA : vérifiez-les et corrigez-les si besoin.
            {durationMs !== null && <span className="text-gray-500"> (analyse en {formatDuration(durationMs)})</span>}
          </p>
          <CVForm key={extractionId} cv={cv} onChange={onChange} />
        </div>
      )}
    </section>
  );
}

// Garde-fou : une nouvelle extraction écrase les corrections faites à la main.
function confirmReplace() {
  return window.confirm("Une nouvelle analyse remplacera le CV actuel et vos corrections. Continuer ?");
}
