export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesSearchText(haystack: string, needle: string): boolean {
  const normalizedNeedle = normalizeSearchText(needle);
  if (!normalizedNeedle) {
    return true;
  }
  return normalizeSearchText(haystack).includes(normalizedNeedle);
}

export function compareLocaleText(a: string, b: string): number {
  return a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true });
}

export function compareIsoTimestamps(
  a: string | null | undefined,
  b: string | null | undefined,
): number {
  const timeA = a ? Date.parse(a) : Number.NaN;
  const timeB = b ? Date.parse(b) : Number.NaN;
  const validA = !Number.isNaN(timeA);
  const validB = !Number.isNaN(timeB);
  if (!validA && !validB) {
    return 0;
  }
  if (!validA) {
    return -1;
  }
  if (!validB) {
    return 1;
  }
  return timeA - timeB;
}
