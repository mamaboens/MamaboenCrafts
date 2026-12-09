const names = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** Bulan berjalan di WIB (toko di Indonesia; WIB tidak punya musim panas, jadi cukup +7 jam). */
export function currentMonth(now = Date.now()): string {
  return new Date(now + 7 * 3600_000).toISOString().slice(0, 7);
}

/** '2026-12' -> '2027-01' */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** '2026-12' -> 'Desember 2026' */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${names[m - 1] ?? ''} ${y}`;
}

export const isMonth = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
