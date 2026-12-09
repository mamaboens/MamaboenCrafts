import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { storeImage } from '@/data/images';
import type { ProcessStep, StoreProfile } from '@/data/types';
import { useStoreProfile } from '@/features/catalog/api';
import { QueryError } from '@/features/catalog/QueryError';
import { ownerError, useSaveStore } from '@/features/owner/api';
import { PhotoGrid } from '@/features/owner/PhotoGrid';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { isPhone } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

type StepDraft = ProcessStep & { key: string };
let seq = 0;

function AboutEditorBody({ initial }: { initial: StoreProfile }) {
  const save = useSaveStore();
  const [headline, setHeadline] = useState(initial.headline ?? '');
  const [story, setStory] = useState(initial.story ?? '');
  const [steps, setSteps] = useState<StepDraft[]>(() => initial.processSteps.map((x) => ({ ...x, key: `s${++seq}` })));
  const [wa, setWa] = useState(initial.whatsapp ?? '');
  const [ig, setIg] = useState(initial.instagram ?? '');
  const [city, setCity] = useState(initial.city ?? '');
  const [bankName, setBankName] = useState(initial.bankName ?? '');
  const [bankAccountName, setBankAccountName] = useState(initial.bankAccountName ?? '');
  const [bankAccountNumber, setBankAccountNumber] = useState(initial.bankAccountNumber ?? '');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const setStep = (key: string, patch: Partial<StepDraft>) => {
    setSteps((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const move = (i: number, j: number) => setSteps((list) => { const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; return n; });

  const submit = () => {
    const e: Record<string, string | undefined> = {};
    if (wa.trim() && !isPhone(wa)) e.wa = 'Nomor diawali 08 atau +628, 10 sampai 14 angka. Kosongkan bila tidak ditampilkan.';
    if (ig.trim() && !/^@?[A-Za-z0-9._]{1,30}$/.test(ig.trim())) e.ig = 'Tulis nama akun saja, misalnya mamaboen.crafts.';
    if (bankAccountNumber.trim() && !/^\d{6,24}$/.test(bankAccountNumber.replace(/[\s-]/g, ''))) {
      e.bank = 'Nomor rekening hanya angka, 6 sampai 24 digit.';
    }
    steps.forEach((s) => { if (!s.title.trim() || !s.body.trim()) e[s.key] = 'Isi judul dan penjelasan langkah, atau hapus langkah ini.'; });
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    save.mutate(
      {
        headline, story, whatsapp: wa, instagram: ig, city,
        bank_name: bankName,
        bank_account_name: bankAccountName,
        bank_account_number: bankAccountNumber.replace(/[\s-]/g, ''),
        process_steps: steps.map(({ title, body, image }) => ({ title: title.trim(), body: body.trim(), ...(image ? { image } : {}) })),
      },
      {
        onSuccess: () => router.push('/tentang'),
        onError: (err) => setErrors({ form: ownerError(err, 'Perubahan gagal disimpan. Periksa koneksi, lalu coba lagi.') }),
      },
    );
  };

  return (
    <Screen label="Ubah halaman Tentang">
      <PageHeader title="Halaman Tentang" fallback="/akun" />
      <AppText variant="body" tone="mute">Isi ini tampil di halaman Tentang Mamaboen Crafts. Kolom kosong tidak ditampilkan ke pelanggan.</AppText>

      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Cerita toko</AppText>
        <TextField label="Judul" value={headline} onChangeText={setHeadline} maxLength={80} help="Juga dipakai di banner beranda bila showcase bulan ini belum diatur." />
        <TextField label="Cerita" value={story} onChangeText={setStory} multiline numberOfLines={8} maxLength={2000}
          help="Pisahkan paragraf dengan satu baris kosong. Ceritakan siapa Mamaboen, sejak kapan, dan dari kota mana." />
      </View>

      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Cara dibuat</AppText>
        <AppText variant="meta" tone="mute">3 sampai 5 langkah bergambar.</AppText>
        {steps.map((s, i) => (
          <View key={s.key} style={styles.card} role="group" aria-label={`Langkah ${i + 1}`}>
            <View style={styles.cardHead}>
              <AppText variant="link">Langkah {i + 1}</AppText>
              <View style={styles.actions}>
                <View style={i === 0 && styles.dim}>
                  <IconButton label={`Naikkan langkah ${i + 1}`} size={36} tone="outline" onPress={() => i > 0 && move(i, i - 1)}>
                    <ArrowUpIcon size={14} color={colors.ink} />
                  </IconButton>
                </View>
                <View style={i === steps.length - 1 && styles.dim}>
                  <IconButton label={`Turunkan langkah ${i + 1}`} size={36} tone="outline" onPress={() => i < steps.length - 1 && move(i, i + 1)}>
                    <ArrowDownIcon size={14} color={colors.ink} />
                  </IconButton>
                </View>
                <IconButton label={`Hapus langkah ${i + 1}`} size={36} tone="outline" onPress={() => setSteps((l) => l.filter((x) => x.key !== s.key))}>
                  <TrashIcon size={14} color={colors.ink} />
                </IconButton>
              </View>
            </View>
            <TextField label="Judul langkah" value={s.title} onChangeText={(t) => setStep(s.key, { title: t })} maxLength={60} />
            <TextField label="Penjelasan" value={s.body} onChangeText={(t) => setStep(s.key, { body: t })} multiline numberOfLines={3} maxLength={300} />
            <PhotoGrid label="Foto langkah" paths={s.image ? [s.image] : []} onChange={(p) => setStep(s.key, { image: p[0] })}
              max={1} bucket="store-media" folder="tentang" resolve={storeImage} itemName={s.title || `langkah ${i + 1}`} />
            {errors[s.key] ? <AppText variant="meta" tone="danger" role="alert">{errors[s.key]}</AppText> : null}
          </View>
        ))}
        {steps.length < 5 ? (
          <Button label="Tambah langkah" kind="secondary" compact icon={<PlusIcon size={16} color={colors.ink} />}
            onPress={() => setSteps((l) => [...l, { key: `s${++seq}`, title: '', body: '' }])} style={{ alignSelf: 'flex-start' }} />
        ) : <AppText variant="meta" tone="mute">Sudah 5 langkah, batas maksimal.</AppText>}
      </View>

      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Kontak</AppText>
        <TextField label="Nomor WhatsApp" value={wa} onChangeText={(t) => { setWa(t); setErrors((e) => ({ ...e, wa: undefined })); }}
          inputMode="tel" keyboardType="phone-pad" placeholder="08xxxxxxxxxx" error={errors.wa}
          help="Dipakai tombol Chat WhatsApp untuk pesanan custom." />
        <TextField label="Instagram" value={ig} onChangeText={(t) => { setIg(t); setErrors((e) => ({ ...e, ig: undefined })); }}
          autoCapitalize="none" placeholder="nama akun tanpa @" error={errors.ig} />
        <TextField label="Kota workshop" value={city} onChangeText={setCity} maxLength={60} placeholder="Contoh: Bekasi" />
      </View>

      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Rekening transfer</AppText>
        <AppText variant="meta" tone="mute">Tampil di halaman pesanan pelanggan untuk pembayaran transfer bank.</AppText>
        <TextField label="Nama bank" value={bankName} onChangeText={setBankName} maxLength={40} placeholder="Contoh: BCA, Mandiri, BRI" />
        <TextField label="Nomor rekening" value={bankAccountNumber} onChangeText={(t) => { setBankAccountNumber(t); setErrors((e) => ({ ...e, bank: undefined })); }}
          keyboardType="number-pad" inputMode="numeric" maxLength={24} error={errors.bank} placeholder="Contoh: 1234567890" />
        <TextField label="Nama pemilik rekening" value={bankAccountName} onChangeText={setBankAccountName} maxLength={80} placeholder="Nama sesuai buku tabungan" />
      </View>

      {errors.form ? <AppText variant="body" tone="danger" role="alert">{errors.form}</AppText> : null}
      <Button label="Simpan dan lihat halaman" onPress={submit} loading={save.isPending} full />
    </Screen>
  );
}

function AboutEditor() {
  const store = useStoreProfile();
  if (!store.data) {
    return (
      <Screen label="Ubah halaman Tentang">
        <PageHeader title="Halaman Tentang" fallback="/akun" />
        {store.isError ? <QueryError title="Isi halaman belum termuat" error={store.error} onRetry={() => store.refetch()} />
          : <View style={styles.skeleton} aria-busy aria-label="Memuat isi halaman" />}
      </Screen>
    );
  }
  return <AboutEditorBody initial={store.data} />;
}

export default function OwnerAboutScreen() {
  return <RequireOwner><AboutEditor /></RequireOwner>;
}

const styles = StyleSheet.create({
  skeleton: { height: 320, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  section: { gap: space.md },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', gap: space.xs },
  dim: { opacity: 0.35 },
});
