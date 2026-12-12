"use client";

import Link from "next/link";
import { useState } from "react";
import type { CV } from "@/lib/schemas";
import { CVStep } from "./components/CVStep";
import { LetterStep } from "./components/LetterStep";
import { MatchStep } from "./components/MatchStep";
import { OffersStep, type SavedOffer } from "./components/OffersStep";

const tabs = [
  { id: "cv", label: "1. Mon CV" },
  { id: "offers", label: "2. Mes offres" },
  { id: "match", label: "3. Correspondance" },
  { id: "letter", label: "4. Ma lettre" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function Home() {
  const [tab, setTab] = useState<TabId>("cv");
  // Tout reste en mémoire : recharger la page efface les données.
  const [cv, setCV] = useState<CV | null>(null);
  const [offers, setOffers] = useState<SavedOffer[]>([]);

  return (
    <main className="max-w-3xl w-full mx-auto p-6 flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold">Matching alternance</h1>
        <p className="text-gray-600">
          Analysez vos chances sur des offres d&apos;alternance et améliorez votre candidature.
        </p>
      </header>

      <nav className="flex gap-2 border-b">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 -mb-px border-b-2 ${
              tab === t.id ? "border-black font-semibold" : "border-transparent text-gray-500 hover:text-black"
            }`}
          >
            {t.label}
            {t.id === "cv" && cv && " ✓"}
            {t.id === "offers" && offers.length > 0 && ` (${offers.length})`}
          </button>
        ))}
      </nav>

      {/* Les onglets restent montés (simplement cachés) pour ne pas perdre le texte saisi. */}
      <div hidden={tab !== "cv"}>
        <CVStep cv={cv} onChange={setCV} />
      </div>
      <div hidden={tab !== "offers"}>
        <OffersStep offers={offers} onChange={setOffers} />
      </div>
      <div hidden={tab !== "match"}>
        <MatchStep cv={cv} offers={offers} />
      </div>
      <div hidden={tab !== "letter"}>
        <LetterStep cv={cv} offers={offers} />
      </div>

      {/* Transparence (AI Act) : ce que fait l'IA, ses limites, où vont les données. */}
      <footer className="mt-8 border-t pt-4 text-sm text-gray-600">
        <details>
          <summary className="cursor-pointer font-medium">À propos de l&apos;IA utilisée</summary>
          <ul className="mt-2 list-disc pl-5 flex flex-col gap-1">
            <li>
              Cet outil utilise une IA pour analyser ton CV, tes offres et ta lettre. Ces textes ne sont pas
              enregistrés : recharger la page efface tout.
            </li>
            <li>
              L&apos;IA extrait les informations et rédige les explications. Les scores sont calculés par des
              règles fixes, visibles dans « Détail du calcul ».
            </li>
            <li>
              L&apos;IA peut se tromper ou oublier une information. Vérifie toujours ce
              qu&apos;elle propose : tu peux tout corriger.
            </li>
            <li>
              Les données personnelles (âge, genre, adresse, photo, nationalité…) sont ignorées et n&apos;entrent
              jamais dans le score.
            </li>
            <li>
              Les scores t&apos;aident à t&apos;orienter et à progresser : ils ne remplacent ni ton jugement, ni
              celui d&apos;un recruteur, et ne doivent pas servir à trier des candidats.
            </li>
          </ul>
        </details>
        {/* Nouvel onglet : quitter cette page effacerait le CV et les offres, gardés en mémoire. */}
        <Link href="/limites" target="_blank" className="mt-3 inline-block underline">
          Limites connues de l&apos;IA (nouvel onglet)
        </Link>
      </footer>
    </main>
  );
}
