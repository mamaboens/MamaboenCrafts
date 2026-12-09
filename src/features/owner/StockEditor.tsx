import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { IconButton } from '@/components/IconButton';
import { MinusIcon, PlusIcon } from '@/components/icons';
import { TextField } from '@/components/TextField';
import { colors, font, radius, space } from '@/theme/tokens';
import { ownerError, useAdjustStock, type OwnerVariant, type StockReason } from './api';

const reasons: { key: StockReason; label: string }[] = [
  { key: 'produksi', label: 'Produksi baru' },
  { key: 'koreksi', label: 'Koreksi hitung' },
  { key: 'rusak', label: 'Rusak atau hilang' },
];

type Props = { variant: OwnerVariant; productName: string; onDone: (message: string) => void; onCancel: () => void };

/**
 * Ubah stok cepat: pemilik menulis jumlah stok yang benar sekarang (bukan selisih),
 * karena itu yang ia hitung di rak. Selisihnya dicatat ke riwayat stok dengan alasan.
 */
export function StockEditor({ variant, productName, onDone, onCancel }: Props) {
  const [next, setNext] = useState(variant.stock);
  const [text, setText] = useState(String(variant.stock));
  const [reason, setReason] = useState<StockReason | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [focused, setFocused] = useState(false);
  const adjust = useAdjustStock();

  const delta = next - variant.stock;
  // Alasan bawaan mengikuti arah perubahan; pemilik tetap bisa memilih lain.
  const chosen: StockReason = reason ?? (delta > 0 ? 'produksi' : 'koreksi');
  const name = `${productName} ${variant.label}`;

  const set = (n: number) => { const v = Math.max(0, n); setNext(v); setText(String(v)); setError(''); };

  const save = () => {
    if (!/^\d+$/.test(text)) return setError('Isi stok dengan angka 0 atau lebih.');
    if (delta === 0) return setError('Stok belum berubah. Ubah angkanya dulu, atau tekan Batal.');
    if (next < variant.reserved) return setError(`${variant.reserved} sedang dipesan, jadi stok minimal ${variant.reserved}.`);
    if (chosen === 'produksi' && delta < 0) return setError('Produksi baru hanya untuk menambah stok. Pilih Koreksi hitung atau Rusak.');
    if (chosen === 'rusak' && delta > 0) return setError('Rusak atau hilang hanya untuk mengurangi stok.');
    adjust.mutate(
      { variantId: variant.id, delta, reason: chosen, note },
      {
        onSuccess: (stock) => onDone(`Stok ${name} sekarang ${stock}.`),
        onError: (e) => setError(ownerError(e, 'Stok gagal disimpan. Periksa koneksi, lalu coba lagi.')),
      },
    );
  };

  return (
    <View style={styles.box} role="group" aria-label={`Ubah stok ${name}`}>
      <View style={styles.row}>
        <AppText variant="link" nativeID={`stok-${variant.id}`}>Stok sekarang</AppText>
        <View style={styles.stepper}>
          <View style={next <= 0 && styles.dim}>
            <IconButton label={`Kurangi stok ${name}`} size={40} tone="outline" onPress={() => set(next - 1)}>
              <MinusIcon size={16} color={colors.ink} />
            </IconButton>
          </View>
          <TextInput
            value={text}
            onChangeText={(t) => { const d = t.replace(/\D/g, ''); setText(d); setNext(d ? Number(d) : 0); setError(''); }}
            inputMode="numeric" keyboardType="number-pad" maxLength={4}
            aria-labelledby={`stok-${variant.id}`}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            style={[styles.input, focused && styles.inputFocus]}
            selectTextOnFocus
          />
          <IconButton label={`Tambah stok ${name}`} size={40} tone="outline" onPress={() => set(next + 1)}>
            <PlusIcon size={16} color={colors.ink} />
          </IconButton>
        </View>
      </View>
      <AppText variant="meta" tone="mute" aria-live="polite">
        {delta === 0 ? `Sebelumnya ${variant.stock}.` : `Sebelumnya ${variant.stock}, ${delta > 0 ? 'bertambah' : 'berkurang'} ${Math.abs(delta)}.`}
      </AppText>

      <View role="radiogroup" aria-label="Alasan perubahan stok" style={styles.reasons}>
        {reasons.map((r) => (
          <Chip key={r.key} kind="option" label={r.label} selected={chosen === r.key} onPress={() => { setReason(r.key); setError(''); }} />
        ))}
      </View>
      <TextField label="Catatan (boleh kosong)" value={note} onChangeText={setNote} placeholder="Misalnya: batch 12 Desember" maxLength={120} />

      {error ? <AppText variant="meta" tone="danger" role="alert">{error}</AppText> : null}
      <View style={styles.buttons}>
        <Button label="Batal" kind="secondary" compact onPress={onCancel} />
        <Button label="Simpan stok" compact loading={adjust.isPending} onPress={save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.md, backgroundColor: colors.cream, borderRadius: radius.control, padding: space.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, flexWrap: 'wrap' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: {
    width: 64, height: 44, borderRadius: radius.control, borderWidth: 1, borderColor: colors.field, backgroundColor: colors.paper,
    textAlign: 'center', fontFamily: font.regular, fontSize: 18, color: colors.ink,
  },
  inputFocus: { borderColor: colors.ink, borderWidth: 2, outlineWidth: 0 },
  dim: { opacity: 0.4 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
});
