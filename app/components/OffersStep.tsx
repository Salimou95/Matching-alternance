"use client";

import { useState, useTransition } from "react";
import { extractOffer } from "../actions";
import type { Offer } from "@/lib/schemas";
import { OfferForm } from "./OfferForm";
import { formatDuration } from "./form-utils";

export type SavedOffer = { id: string; offer: Offer };

export function OffersStep({
  offers,
  onChange,
}: {
  offers: SavedOffer[];
  onChange: (offers: SavedOffer[]) => void;
}) {
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<Offer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  // Change à chaque extraction : réinitialise les champs-listes (non contrôlés)
  const [extractionId, setExtractionId] = useState(0);
  const [pending, startTransition] = useTransition();

  const handleExtract = () => {
    setError(null);
    setDraft(null);
    setDurationMs(null);
    startTransition(async () => {
      const result = await extractOffer(text);
      if (result.ok) {
        setDraft(result.data);
        setDurationMs(result.durationMs);
        setExtractionId((n) => n + 1);
      } else {
        setError(result.error);
      }
    });
  };

  const addDraft = () => {
    if (!draft) return;
    onChange([...offers, { id: crypto.randomUUID(), offer: draft }]);
    setDraft(null);
    setText("");
    setDurationMs(null);
  };

  const updateOffer = (id: string, offer: Offer) =>
    onChange(offers.map((o) => (o.id === id ? { ...o, offer } : o)));

  const removeOffer = (id: string) => onChange(offers.filter((o) => o.id !== id));

  return (
    <section className="flex flex-col gap-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        className="border rounded p-2"
        placeholder="Collez le texte d'une offre ici"
      />

      <button
        onClick={handleExtract}
        disabled={pending}
        className="bg-black text-white p-2 rounded disabled:opacity-50"
      >
        {pending ? "Analyse en cours…" : "Extraire les informations"}
      </button>

      {error && <p className="text-red-700">{error}</p>}

      {draft && (
        <div className="border rounded p-4 flex flex-col gap-3">
          <p className="text-sm text-amber-700">
            Informations pré-remplies par une IA : vérifiez-les et corrigez-les avant de l&apos;ajouter.
            {durationMs !== null && <span className="text-gray-500"> (analyse en {formatDuration(durationMs)})</span>}
          </p>
          <OfferForm key={extractionId} offer={draft} onChange={setDraft} />
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setDraft(null)}
              className="border rounded px-3 py-2 hover:bg-gray-100">
              Annuler
            </button>
            <button type="button" onClick={addDraft}
              className="bg-black text-white rounded px-3 py-2">
              Ajouter à ma liste
            </button>
          </div>
        </div>
      )}

      <h2 className="text-lg font-semibold mt-4">Mes offres ({offers.length})</h2>
      {offers.length === 0 && <p className="text-gray-500">Aucune offre pour l&apos;instant.</p>}

      <ul className="flex flex-col gap-2">
        {offers.map(({ id, offer }) => (
          <li key={id}>
            <details className="border rounded p-3">
              <summary className="cursor-pointer font-medium">
                {offer.title || "Sans titre"}
                {offer.company && <span className="text-gray-500"> · {offer.company}</span>}
              </summary>
              <div className="mt-3 flex flex-col gap-3">
                <OfferForm offer={offer} onChange={(o) => updateOffer(id, o)} />
                <button type="button" onClick={() => removeOffer(id)}
                  className="self-end text-sm text-red-700 hover:underline">
                  Supprimer cette offre
                </button>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
