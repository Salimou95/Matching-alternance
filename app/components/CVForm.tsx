"use client";

import { educationLevels, type CV } from "@/lib/schemas";
import { toList } from "./form-utils";

type Experience = CV["experiences"][number];

// Formulaire d'édition du CV. Les champs-listes ne sont pas contrôlés :
// le parent doit changer la `key` du composant quand le CV est remplacé.
export function CVForm({ cv, onChange }: { cv: CV; onChange: (cv: CV) => void }) {
  const update = <K extends keyof CV>(key: K, value: CV[K]) => onChange({ ...cv, [key]: value });

  const updateExperience = (index: number, field: keyof Experience, value: string) =>
    update(
      "experiences",
      cv.experiences.map((exp, i) => (i === index ? { ...exp, [field]: value } : exp))
    );

  const addExperience = () =>
    update("experiences", [...cv.experiences, { title: "", company: "", description: "" }]);

  const removeExperience = (index: number) =>
    update("experiences", cv.experiences.filter((_, i) => i !== index));

  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="col-span-2">
        Poste visé
        <input className="border w-full p-1" value={cv.targetTitle ?? ""}
          onChange={(e) => update("targetTitle", e.target.value || null)} />
      </label>
      <label>
        Diplôme en cours
        <input className="border w-full p-1" value={cv.currentDegree ?? ""}
          onChange={(e) => update("currentDegree", e.target.value || null)} />
      </label>
      <label>
        Niveau d&apos;études
        <select className="border w-full p-1" value={cv.educationLevel}
          onChange={(e) => update("educationLevel", e.target.value as CV["educationLevel"])}>
          {educationLevels.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <label>
        Villes souhaitées (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={cv.cities.join(", ")}
          onBlur={(e) => update("cities", toList(e.target.value))} />
      </label>
      <label>
        Rythme
        <input className="border w-full p-1" value={cv.rhythm ?? ""}
          onChange={(e) => update("rhythm", e.target.value || null)} />
      </label>
      <label>
        Disponibilité
        <input className="border w-full p-1" value={cv.startDate ?? ""}
          onChange={(e) => update("startDate", e.target.value || null)} />
      </label>
      <label>
        Langues (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={cv.languages.join(", ")}
          onBlur={(e) => update("languages", toList(e.target.value))} />
      </label>
      <label className="col-span-2">
        Compétences (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={cv.skills.join(", ")}
          onBlur={(e) => update("skills", toList(e.target.value))} />
      </label>
      <label className="col-span-2">
        Qualités / soft skills (séparées par des virgules)
        <input className="border w-full p-1" defaultValue={cv.softSkills.join(", ")}
          onBlur={(e) => update("softSkills", toList(e.target.value))} />
      </label>

      <fieldset className="col-span-2 flex flex-col gap-3">
        <legend className="font-semibold">Expériences et projets</legend>
        {cv.experiences.map((exp, i) => (
          <div key={i} className="border rounded p-3 grid grid-cols-2 gap-2">
            <label>
              Intitulé
              <input className="border w-full p-1" value={exp.title}
                onChange={(e) => updateExperience(i, "title", e.target.value)} />
            </label>
            <label>
              Entreprise / contexte
              <input className="border w-full p-1" value={exp.company}
                onChange={(e) => updateExperience(i, "company", e.target.value)} />
            </label>
            <label className="col-span-2">
              Description
              <textarea className="border w-full p-1" rows={2} value={exp.description}
                onChange={(e) => updateExperience(i, "description", e.target.value)} />
            </label>
            <button type="button" onClick={() => removeExperience(i)}
              className="col-span-2 justify-self-end text-sm text-red-700 hover:underline">
              Supprimer cette expérience
            </button>
          </div>
        ))}
        <button type="button" onClick={addExperience}
          className="self-start border rounded px-3 py-1 hover:bg-gray-100">
          + Ajouter une expérience
        </button>
      </fieldset>
    </div>
  );
}
