/** Nilai atas sumbu Y yang bulat dan habis dibagi jumlah garis grid (sama dengan AreaChartView di app). */
export const GRID_LINES = 4;

export function niceMax(max: number): number {
  if (max <= GRID_LINES) return GRID_LINES;
  const step = Math.ceil(max / GRID_LINES);
  const magnitude = 10 ** Math.floor(Math.log10(step));
  const nice = [1, 2, 5, 10].find((n) => n * magnitude >= step) ?? 10;
  return nice * magnitude * GRID_LINES;
}

/** Label sumbu Y dari atas ke bawah. */
export const axisTicks = (max: number) =>
  Array.from({ length: GRID_LINES + 1 }, (_, i) => (max * (GRID_LINES - i)) / GRID_LINES);
