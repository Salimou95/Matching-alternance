## Installation

membre du groupe :

Salimou

**Prérequis :** [Node.js](https://nodejs.org) 20.9 ou plus et [Ollama](https://ollama.com).

1. Récupérer le projet et installer les dépendances :

   ```bash
   git clone https://github.com/Salimou95/Matching-alternance.git
   cd Matching-alternance
   npm install
   ```

2. Télécharger le modèle (environ 5 Go) :

   ```bash
   ollama pull qwen3:8b
   ```

3. Créer un fichier `.env.local` à la racine :

   ```
   AI_MODEL=qwen3:8b
   ```

4. Vérifier qu'Ollama est lancé, puis démarrer l'application :

   ```bash
   npm run dev
   ```

5. Ouvrir http://localhost:3000.

En cas de problème, http://localhost:3000/api/hello permet de vérifier que le modèle répond.

## Architecture

**Technologies :** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Vercel AI SDK 7, Zod 4, Ollama.

```
app/
├── page.tsx             # page unique en 4 onglets
├── actions.ts           # appels à l'IA, côté serveur
├── components/          # un composant par onglet, et les formulaires
└── api/hello/route.ts   # test de connexion au modèle
lib/
├── ai.ts                # choix du modèle
├── prompts.ts           # prompts versionnés
├── schemas.ts           # schémas Zod des réponses attendues
├── scoring.ts           # calcul du score CV / offre
└── letter-checks.ts     # calcul du score de la lettre
```

**Le parcours :**

1. **Mon CV** et **Mes offres** : l'étudiant colle un texte, l'IA en extrait les informations, puis il les corrige.
2. **Correspondance** : l'IA vérifie chaque compétence en citant une preuve du CV, le code calcule le score, puis l'IA l'explique.
3. **Ma lettre** : le code vérifie des critères objectifs et l'IA note la qualité.

**Les scores sur 100 :**

| Score | Répartition |
|---|---|
| CV / offre | Compétences obligatoires 60, compétences « un plus » 15, critères pratiques 25 |
| Lettre | Critères vérifiés par le code 40, qualité notée par l'IA 60 |

Il n'y a pas de base de données : tout reste en mémoire, et recharger la page efface les données.

## Choix du modèle

Le projet utilise **qwen3:8b**, exécuté en local avec Ollama.

**Pourquoi ce choix :**

- **Confidentialité** : un CV contient des données personnelles, et ici elles ne quittent pas l'ordinateur.
- **Coût** : pas de clé API ni de facturation à l'usage.
- **Taille** : le modèle est assez léger pour tourner sur un ordinateur personnel, de préférence avec une carte graphique.
- **Réponses structurées** : il renvoie du JSON conforme aux schémas Zod, ce dont toute l'application dépend.

**Ses limites :** un petit modèle se trompe plus souvent qu'un grand. C'est pourquoi l'étudiant peut corriger chaque extraction, et le score CV / offre est calculé par le code plutôt que par l'IA.

Pour essayer un autre modèle Ollama, il suffit de le télécharger, de changer `AI_MODEL` dans `.env.local` et de redémarrer l'application.
