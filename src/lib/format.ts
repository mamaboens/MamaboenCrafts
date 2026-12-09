const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** 49999 -> "Rp 49.999" */
export function formatRupiah(value: number): string {
  return `Rp ${rupiah.format(value)}`;
}

/** Rentang harga varian: "Rp 49.999" atau "Rp 49.999 sampai Rp 59.999". */
export function formatPriceRange(prices: number[]): string {
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatRupiah(min) : `${formatRupiah(min)} sampai ${formatRupiah(max)}`;
}


/** Nomor HP Indonesia: 08xx atau +628xx, 10 sampai 14 angka. */
export const isPhone = (v: string) => /^(\+62|62|0)8\d{7,11}$/.test(v.replace(/[\s-]/g, ''));

const dateTimeWib = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

/** Format waktu Indonesia Barat: "9 Des 2026, 16.30 WIB". */
export function formatDateTime(iso: string): string {
  return `${dateTimeWib.format(new Date(iso))} WIB`;
}
