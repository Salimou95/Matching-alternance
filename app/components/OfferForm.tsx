"use client";

import { contractTypes, educationLevels, remoteModes, type Offer } from "@/lib/schemas";
import { toList } from "./form-utils";

// Formulaire d'édition d'une offre. Les champs-listes ne sont pas contrôlés :
// le parent doit changer la `key` du composant quand l'offre est remplacée.
export function OfferForm({ offer, onChange }: { offer: Offer; onChange: (offer: Offer) => void }) {
  const update = <K extends keyof Offer>(key: K, value: Offer[K]) => onChange({ ...offer, [key]: value });

  return (
    <div className="grid grid-cols-2 gap-3">
      <label>
        Intitulé
        <input className="border w-full p-1" value={offer.title}
          onChange={(e) => update("title", e.target.value)} />
      </label>
      <label>
        Entreprise
        <input className="border w-full p-1" value={offer.company}
          onChange={(e) => update("company", e.target.value)} />
      </label>
      <label>
        Villes (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={offer.cities.join(", ")}
          onBlur={(e) => update("cities", toList(e.target.value))} />
      </label>
      <label>
        Contrat
        <select className="border w-full p-1" value={offer.contract}
          onChange={(e) => update("contract", e.target.value as Offer["contract"])}>
          {contractTypes.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>
        Télétravail
        <select className="border w-full p-1" value={offer.remote}
          onChange={(e) => update("remote", e.target.value as Offer["remote"])}>
          {remoteModes.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label>
        Niveau d&apos;études
        <select className="border w-full p-1" value={offer.educationLevel}
          onChange={(e) => update("educationLevel", e.target.value as Offer["educationLevel"])}>
          {educationLevels.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <label>
        Rythme
        <input className="border w-full p-1" value={offer.rhythm ?? ""}
          onChange={(e) => update("rhythm", e.target.value || null)} />
      </label>
      <label>
        Date de début
        <input className="border w-full p-1" value={offer.startDate ?? ""}
          onChange={(e) => update("startDate", e.target.value || null)} />
      </label>
      <label className="col-span-2">
        Compétences obligatoires (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={offer.requiredSkills.join(", ")}
          onBlur={(e) => update("requiredSkills", toList(e.target.value))} />
      </label>
      <label className="col-span-2">
        Compétences « un plus » (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={offer.niceToHaveSkills.join(", ")}
          onBlur={(e) => update("niceToHaveSkills", toList(e.target.value))} />
      </label>
      <label className="col-span-2">
        Qualités / soft skills (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={offer.softSkills.join(", ")}
          onBlur={(e) => update("softSkills", toList(e.target.value))} />
      </label>
    </div>
  );
}
