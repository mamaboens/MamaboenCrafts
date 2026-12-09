import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';

import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { ArrowUpIcon, ImageSquareIcon, XIcon } from '@/components/icons';
import { Touchable } from '@/components/Touchable';
import type { ImageSrc } from '@/data/types';
import { colors, radius, space } from '@/theme/tokens';
import { ownerError, uploadPhoto } from './api';

type Props = {
  label: string;
  paths: string[];
  onChange: (paths: string[]) => void;
  max: number;
  bucket: 'product-images' | 'store-media';
  folder: string;
  resolve: (path: string) => ImageSrc | null;
  /** Nama barang untuk label pembaca layar. */
  itemName: string;
  help?: string;
};

/**
 * Foto: unggah dari galeri, hapus, dan jadikan foto utama (foto pertama tampil di card).
 * Unggahan langsung ke Storage; path baru tersimpan ke produk saat pemilik menekan Simpan.
 */
export function PhotoGrid({ label, paths, onChange, max, bucket, folder, resolve, itemName, help }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async () => {
    setError('');
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: max - paths.length > 1,
      selectionLimit: max - paths.length,
      quality: 1,
    });
    if (res.canceled) return;
    setBusy(true);
    try {
      const added: string[] = [];
      for (const a of res.assets.slice(0, max - paths.length)) {
        added.push(await uploadPhoto(bucket, folder, a.uri, a.width, a.height));
      }
      onChange([...paths, ...added]);
    } catch (e) {
      setError(ownerError(e, 'Foto gagal diunggah. Periksa koneksi, lalu coba lagi.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap} role="group" aria-label={label}>
      <View style={styles.head}>
        <AppText variant="link">{label}</AppText>
        <AppText variant="meta" tone="mute">{paths.length} dari {max}</AppText>
      </View>
      <View style={styles.grid}>
        {paths.map((p, i) => {
          const src = resolve(p);
          return (
            <View key={p} style={styles.tile}>
              {src ? <Image source={src} style={styles.img} contentFit="cover" accessibilityLabel={`Foto ${i + 1} ${itemName}`} /> : null}
              {i === 0 && max > 1 ? (
                <View style={styles.mainTag}><AppText variant="meta" tone="night">Utama</AppText></View>
              ) : null}
              <View style={styles.actions}>
                {i > 0 ? (
                  <IconButton label={`Jadikan foto ${i + 1} foto utama`} size={32} elevated
                    onPress={() => onChange([p, ...paths.filter((x) => x !== p)])}>
                    <ArrowUpIcon size={14} color={colors.ink} />
                  </IconButton>
                ) : null}
                <IconButton label={`Hapus foto ${i + 1}`} size={32} elevated
                  onPress={() => onChange(paths.filter((x) => x !== p))}>
                  <XIcon size={14} color={colors.ink} />
                </IconButton>
              </View>
            </View>
          );
        })}
        {paths.length < max ? (
          <Touchable role="button" aria-label={busy ? 'Mengunggah foto' : `Tambah foto ${itemName}`} disabled={busy} onPress={pick}
            style={({ hovered }) => [styles.tile, styles.add, hovered && { borderColor: colors.mute }]}>
            {busy ? <ActivityIndicator color={colors.goldDeep} /> : <ImageSquareIcon size={24} color={colors.goldDeep} aria-hidden />}
            <AppText variant="meta" tone="goldDeep">{busy ? 'Mengunggah…' : 'Tambah foto'}</AppText>
          </Touchable>
        ) : null}
      </View>
      {error ? <AppText variant="meta" tone="danger" role="alert">{error}</AppText>
        : help ? <AppText variant="meta" tone="mute">{help}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    width: '31.5%', aspectRatio: 1, borderRadius: radius.photo, overflow: 'hidden', backgroundColor: colors.sand,
  },
  img: { width: '100%', height: '100%' },
  mainTag: {
    position: 'absolute', left: space.xs, bottom: space.xs, backgroundColor: colors.gold,
    borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 1,
  },
  actions: { position: 'absolute', top: space.xs, right: space.xs, flexDirection: 'row', gap: space.xs },
  add: {
    alignItems: 'center', justifyContent: 'center', gap: space.xs, borderWidth: 1, borderStyle: 'dashed',
    borderColor: colors.field, backgroundColor: colors.paper,
  },
});
