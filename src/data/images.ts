import { SUPABASE_URL } from '@/lib/config';
import type { ImageSrc } from './types';

/**
 * Foto produk awal dibundel di aplikasi agar katalog langsung tampil tanpa unggah.
 * Produk yang ditambah pemilik nanti memakai foto di Supabase Storage (bucket product-images).
 */
/** Kunci = path di tabel product_images untuk 7 produk awal (<slug>/detail.jpg). */
const local: Record<string, { card: number; detail: number }> = {
  'strap-manik-pastel/detail.jpg': {
    card: require('../../assets/content/strap-manik-pastel-card.jpg'),
    detail: require('../../assets/content/strap-manik-pastel-detail.jpg'),
  },
  'gelang-kristal-mutiara-air-tawar/detail.jpg': {
    card: require('../../assets/content/gelang-kristal-mutiara-air-tawar-card.jpg'),
    detail: require('../../assets/content/gelang-kristal-mutiara-air-tawar-detail.jpg'),
  },
  'gelang-bunga-jingga-hijau/detail.jpg': {
    card: require('../../assets/content/gelang-bunga-jingga-hijau-card.jpg'),
    detail: require('../../assets/content/gelang-bunga-jingga-hijau-detail.jpg'),
  },
  'gelang-daisy-putih/detail.jpg': {
    card: require('../../assets/content/gelang-daisy-putih-card.jpg'),
    detail: require('../../assets/content/gelang-daisy-putih-detail.jpg'),
  },
  'gelang-bunga-kristal/detail.jpg': {
    card: require('../../assets/content/gelang-bunga-kristal-card.jpg'),
    detail: require('../../assets/content/gelang-bunga-kristal-detail.jpg'),
  },
  'gelang-bunga-merah/detail.jpg': {
    card: require('../../assets/content/gelang-bunga-merah-card.jpg'),
    detail: require('../../assets/content/gelang-bunga-merah-detail.jpg'),
  },
  'gelang-bunga-pastel/detail.jpg': {
    card: require('../../assets/content/gelang-bunga-pastel-card.jpg'),
    detail: require('../../assets/content/gelang-bunga-pastel-detail.jpg'),
  },
};

/** Foto untuk langkah proses di halaman Tentang (kunci = nilai "image" di store_profile.process_steps). */
export const storeImages: Record<string, number> = {
  'pembuat-mamaboen': require('../../assets/content/pembuat-mamaboen.jpg'),
  kemasan: require('../../assets/content/kemasan.jpg'),
  'video-poster': require('../../assets/content/video-poster.jpg'),
  'gelang-bunga-kristal-detail': require('../../assets/content/gelang-bunga-kristal-detail.jpg'),
};

export const storyVideo: number = require('../../assets/content/cerita-mamaboen-720p.mp4');

/** Identitas visual resmi Mamaboen Crafts (emblem manik bunga dan logo penuh). */
export const brandLogoMark: number = require('../../assets/logo-mark.png');
export const brandLogoFull: number = require('../../assets/logo-full.png');

export function storageUrl(bucket: string, path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

/** Foto produk dari path: foto awal dibundel di aplikasi, foto unggahan pemilik dari Storage. */
export function productImage(path: string | undefined, size: 'card' | 'detail' = 'card'): ImageSrc | null {
  if (!path) return null;
  const l = local[path];
  if (l) return l[size];
  return { uri: storageUrl('product-images', path) };
}

export function productImages(paths: string[]): { card: ImageSrc; detail: ImageSrc } {
  return {
    card: productImage(paths[0], 'card') ?? { uri: '' },
    detail: productImage(paths[0], 'detail') ?? { uri: '' },
  };
}

/** Foto toko (langkah proses, banner showcase, sampul kategori): kunci bawaan atau path di bucket store-media. */
export function storeImage(key: string | null | undefined): ImageSrc | null {
  if (!key) return null;
  return storeImages[key] ?? { uri: storageUrl('store-media', key) };
}
