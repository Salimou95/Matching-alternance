// Les listes sont éditées comme texte libre et découpées à la sortie du champ (onBlur),
// sinon on ne pourrait pas taper de virgule.
export const toList = (value: string) =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const formatDuration = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
