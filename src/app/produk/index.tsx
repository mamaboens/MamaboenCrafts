import { Redirect } from 'expo-router';

/** /produk tidak punya daftar sendiri; daftar produk ada di Kategori dan Cari. */
export default function ProductsIndex() {
  return <Redirect href="/kategori" />;
}
