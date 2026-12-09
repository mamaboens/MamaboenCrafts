import { router, usePathname, type Href } from 'expo-router';

import { BottomNav, type NavItem } from '@/components/BottomNav';
import { ChartBarIcon, HandbagSimpleIcon, HouseIcon, PackageIcon, ReceiptIcon, SquaresFourIcon, StarIcon, UserIcon } from '@/components/icons';
import { useAuth } from '@/features/auth/AuthProvider';
import { cartCount, useCart } from '@/features/cart/store';
import { ownerPendingCount, useOwnerOrders } from '@/features/orders/api';

type Tab = NavItem & { href: Href; match: (path: string) => boolean };

const home: Tab = { key: 'beranda', label: 'Beranda', href: '/', match: () => false, icon: (c) => <HouseIcon size={22} color={c} /> };
const account: Tab = { key: 'akun', label: 'Akun', href: '/akun', match: (p) => p.startsWith('/akun'), icon: (c) => <UserIcon size={22} color={c} /> };

/**
 * Navigasi utama sesuai role.
 * Pelanggan: Beranda, Kategori, Keranjang, Akun.
 * Pemilik: Dashboard, Pesanan, Produk, Showcase, Akun (5 tab pas di layar 390 px).
 * Pemilik tetap bisa melihat tampilan toko pelanggan dari Dashboard atau Akun.
 */
export function TabNav() {
  const pathname = usePathname();
  const { role } = useAuth();
  const isOwner = role === 'owner';
  const count = useCart((s) => cartCount(s.lines));
  const ownerOrders = useOwnerOrders(isOwner);
  const pendingOrders = ownerPendingCount(ownerOrders.data);

  const tabs: Tab[] = isOwner
    ? [
      { key: 'dashboard', label: 'Dashboard', href: '/kelola/dashboard', match: (p) => p.startsWith('/kelola/dashboard'), icon: (c) => <ChartBarIcon size={22} color={c} /> },
      { key: 'pesanan', label: 'Pesanan', href: '/kelola/pesanan', badge: pendingOrders, match: (p) => p.startsWith('/kelola/pesanan'), icon: (c) => <ReceiptIcon size={22} color={c} /> },
      { key: 'produk', label: 'Produk', href: '/kelola/produk', match: (p) => p.startsWith('/kelola/produk'), icon: (c) => <PackageIcon size={22} color={c} /> },
      { key: 'showcase', label: 'Showcase', href: '/kelola/showcase', match: (p) => p.startsWith('/kelola/showcase'), icon: (c) => <StarIcon size={22} color={c} /> },
      account,
    ]
    : [
      home,
      { key: 'kategori', label: 'Kategori', href: '/kategori', match: (p) => p.startsWith('/kategori'), icon: (c) => <SquaresFourIcon size={22} color={c} /> },
      { key: 'keranjang', label: 'Keranjang', href: '/keranjang', badge: count, match: (p) => p.startsWith('/keranjang'), icon: (c) => <HandbagSimpleIcon size={22} color={c} /> },
      account,
    ];

  const active = tabs.find((t) => t.match(pathname))?.key ?? (isOwner ? '' : 'beranda');

  return (
    <BottomNav items={tabs} active={active}
      onSelect={(k) => { const t = tabs.find((x) => x.key === k); if (t) router.navigate(t.href); }} />
  );
}
