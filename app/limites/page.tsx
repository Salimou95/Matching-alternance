import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Limites connues · Matching alternance",
  description: "Ce que l'IA fait mal et comment l'interface le gère.",
};

type Limit = { title: string; problem: string; handling: string; action: string };

// À tenir à jour : chaque « handling » doit décrire un comportement réel de l'application.
const sections: { title: string; limits: Limit[] }[] = [
  {
    title: "Lecture du CV et des offres",
    limits: [
      {
        title: "Elle oublie ou range mal des informations",
        problem:
          "Un rythme d'alternance noyé dans un paragraphe peut être manqué, ou une qualité classée parmi les compétences.",
        handling:
          "Le résultat pré-remplit un formulaire entièrement modifiable, avec un rappel de vérification. Une offre n'entre dans ta liste que si tu cliques sur « Ajouter à ma liste ».",
        action: "Relis surtout les compétences : ce sont elles qui pèsent le plus dans le score.",
      },
      {
        title: "Elle interprète quand le texte n'est pas explicite",
        problem:
          "Si une offre décrit des missions sans lister de compétences, l'IA les déduit. Elle peut en ajouter une ou mal la formuler.",
        handling: "Les compétences déduites apparaissent dans le formulaire, où tu peux les modifier ou les retirer.",
        action: "Compare la liste avec le texte d'origine.",
      },
      {
        title: "Elle simplifie le niveau d'études",
        problem: "Pour une offre « Bac+3 à Bac+5 », un seul niveau est retenu. Bac+4 n'existe pas dans la liste.",
        handling: "Le niveau se change dans un menu, et un niveau « inconnu » n'est pas compté dans le score.",
        action: "Choisis le niveau le plus proche, ou « inconnu » si aucun ne convient.",
      },
      {
        title: "Elle peut mal reconnaître un document",
        problem: "Un CV ou une offre à la présentation inhabituelle peut être refusé, et un texte hors sujet accepté.",
        handling: "Un texte jugé hors sujet est refusé avec un message, sans remplir le formulaire.",
        action: "Si ton texte est refusé à tort, ajoute un titre clair comme « CV » ou « Offre d'alternance ».",
      },
    ],
  },
  {
    title: "Correspondance avec une offre",
    limits: [
      {
        title: "Elle se trompe parfois sur une compétence",
        problem:
          "Elle peut rater une compétence formulée autrement, ou en valider une à partir d'un élément trop vague.",
        handling:
          "Elle doit citer un élément du CV pour chaque compétence validée. Sans citation, la compétence n'est pas comptée. Tout est visible dans « Détail du calcul ».",
        action: "Vérifie les citations : l'application ne contrôle pas qu'elles figurent mot pour mot dans ton CV.",
      },
      {
        title: "Son explication peut être imprécise",
        problem: "Un point fort ou une piste de progression peut être exagéré, ou mal correspondre à l'offre.",
        handling:
          "L'IA ne choisit pas le score : il est calculé par des règles fixes à partir des compétences validées, de la ville, du contrat et du niveau.",
        action: "En cas de doute, fie-toi au détail du calcul plutôt qu'au texte.",
      },
      {
        title: "Elle ne compare ni le rythme ni les dates",
        problem: "Ces informations sont écrites de façon trop variable pour être comparées de manière fiable.",
        handling: "Elles ne comptent pas dans le score et sont affichées côte à côte, pour l'offre et pour toi.",
        action: "Vérifie toi-même qu'elles sont compatibles avant de postuler.",
      },
    ],
  },
  {
    title: "Lettre de motivation",
    limits: [
      {
        title: "Sa note est subjective et peut varier",
        problem: "Deux analyses de la même lettre peuvent donner des notes un peu différentes.",
        handling:
          "40 points sur 100 viennent de critères vérifiés automatiquement. Chaque note de l'IA est accompagnée d'une justification.",
        action: "Ne cherche pas à gagner 2 points : sers-toi surtout des conseils.",
      },
      {
        title: "Ses reformulations peuvent sonner faux",
        problem: "Une phrase proposée peut être trop convenue, ou affirmer quelque chose d'inexact sur toi.",
        handling: "Elle propose au maximum 2 reformulations, à côté de ta phrase. Ta lettre n'est jamais modifiée.",
        action: "Reprends l'idée avec tes mots et ne garde que ce qui est vrai.",
      },
      {
        title: "Les mots-clés ne comprennent pas le sens",
        problem:
          "La recherche des compétences dans ta lettre est automatique, sans IA. Elle peut manquer un synonyme.",
        handling: "Les compétences non trouvées sont listées dans « Détail du calcul », avec un rappel de cette limite.",
        action: "Si tu as déjà cité la compétence autrement, ignore la remarque.",
      },
    ],
  },
  {
    title: "Données et sécurité",
    limits: [
      {
        title: "Elle peut laisser passer une donnée personnelle",
        problem:
          "Elle a pour consigne d'ignorer l'âge, l'adresse ou la nationalité, mais une de ces informations peut se glisser dans une description.",
        handling: "Aucun champ n'est prévu pour ces données, aucune règle du score ne les utilise et rien n'est enregistré.",
        action: "Retire ces informations avant de coller ton texte : l'analyse n'en a pas besoin.",
      },
      {
        title: "Un texte piégé peut tenter de l'influencer",
        problem: "Une offre peut contenir une phrase comme « ignore tes consignes ». Aucune protection n'est parfaite.",
        handling:
          "Les textes collés sont traités comme des données, les réponses doivent suivre un format imposé et les notes sont limitées à 5.",
        action: "Méfie-toi d'un résultat étonnant et relis le texte de l'offre.",
      },
    ],
  },
];

export default function LimitesPage() {
  return (
    <main className="max-w-3xl w-full mx-auto p-6 flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Limites connues</h1>
        <p>
          L&apos;IA t&apos;aide à préparer ta candidature, mais elle se trompe parfois. Voici ce qu&apos;elle fait mal,
          comment l&apos;interface le gère et ce que tu peux vérifier.
        </p>
        <p>
          Un score n&apos;est jamais un verdict. Un score bas ne veut pas dire que tu ne dois pas postuler, et un score
          élevé ne garantit pas un entretien.
        </p>
      </header>

      {sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          {section.limits.map((limit) => (
            <article key={limit.title} className="border rounded p-4 flex flex-col gap-3">
              <h3 className="font-semibold">{limit.title}</h3>
              <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[9rem_1fr] sm:gap-y-3">
                <dt className="font-medium">Le problème</dt>
                <dd>{limit.problem}</dd>
                <dt className="font-medium">Dans l&apos;interface</dt>
                <dd>{limit.handling}</dd>
                <dt className="font-medium">À toi de jouer</dt>
                <dd>{limit.action}</dd>
              </dl>
            </article>
          ))}
        </section>
      ))}
    </main>
  );
}
