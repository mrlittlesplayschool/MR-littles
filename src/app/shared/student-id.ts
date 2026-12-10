/** Office-only student ID, e.g. 7 → "MR00007". Shown in the dashboard only, never to parents. */
export function studentCode(id: number | string | null | undefined): string {
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? 'MR' + String(Math.trunc(n)).padStart(5, '0') : '';
}
