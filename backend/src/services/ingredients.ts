export function normalizeIngredient(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b(s?oes)\b/g, " ")
    .replace(/ies$/, "y")
    .replace(/(es|s)$/i, "");
}

export function parseIngredientNames(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return [
    ...new Set(
      value
        .split(",")
        .map(normalizeIngredient)
        .filter(Boolean)
    ),
  ];
}
