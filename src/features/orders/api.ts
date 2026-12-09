import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import type { OrderStep } from '@/components/Meters';
import type { Order, OrderItem, OrderStatus, OrderStatusEvent, ShippingRate } from '@/data/types';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCart, type CartLine } from '@/features/cart/store';
import { supabase } from '@/lib/supabase';

function db() {
  if (!supabase) throw new Error('Alamat server belum diisi.');
  return supabase;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ORDER_STATUS_INFO: Record<OrderStatus, {
  label: string;
  step?: OrderStep;
  customerAction?: boolean;
  ownerAction?: boolean;
}> = {
  menunggu_pembayaran: { label: 'Menunggu Pembayaran', step: 'Menunggu Pembayaran', customerAction: true },
  menunggu_konfirmasi: { label: 'Menunggu Konfirmasi', step: 'Menunggu Konfirmasi', ownerAction: true },
  dibayar: { label: 'Dibayar', step: 'Dibayar', ownerAction: true },
  diproses: { label: 'Diproses', step: 'Diproses', ownerAction: true },
  dikirim: { label: 'Dikirim', step: 'Dikirim', customerAction: true },
  selesai: { label: 'Selesai', step: 'Selesai' },
  dibatalkan: { label: 'Dibatalkan' },
};

type ShippingRateRow = {
  id: string;
  zone: string;
  courier: string;
  service: string;
  price: number;
  eta_days: string | null;
  is_active: boolean;
};

type OrderRow = {
  id: string;
  order_number: string;
  customer_id: string;
  status: OrderStatus;
  ship_recipient: string;
  ship_phone: string;
  ship_street: string;
  ship_city: string;
  ship_postal_code: string;
  shipping_rate_id: string | null;
  courier: string;
  courier_service: string;
  tracking_number: string | null;
  note: string | null;
  subtotal: number;
  shipping_cost: number;
  total: number;
  payment_proof_path: string | null;
  reject_reason: string | null;
  pay_before: string;
  paid_at: string | null;
  shipped_at: string | null;
  completed_at: string | null;
  created_at: string;
  order_items?: {
    id: string;
    variant_id: string | null;
    product_name: string;
    variant_label: string;
    unit_price: number;
    quantity: number;
  }[];
  order_status_history?: {
    id: number;
    from_status: OrderStatus | null;
    to_status: OrderStatus;
    note: string | null;
    created_at: string;
  }[];
};

const ORDER_SELECT =
  'id, order_number, customer_id, status, ship_recipient, ship_phone, ship_street, ship_city, ship_postal_code,' +
  ' shipping_rate_id, courier, courier_service, tracking_number, note, subtotal, shipping_cost, total,' +
  ' payment_proof_path, reject_reason, pay_before, paid_at, shipped_at, completed_at, created_at,' +
  ' order_items(id, variant_id, product_name, variant_label, unit_price, quantity),' +
  ' order_status_history(id, from_status, to_status, note, created_at)';

function toRate(r: ShippingRateRow): ShippingRate {
  return {
    id: r.id,
    zone: r.zone,
    courier: r.courier,
    service: r.service,
    price: r.price,
    etaDays: r.eta_days,
    isActive: r.is_active,
  };
}

function toOrder(r: OrderRow, customer?: { full_name: string; whatsapp: string | null }): Order {
  const items: OrderItem[] = (r.order_items ?? []).map((i) => ({
    id: i.id,
    variantId: i.variant_id,
    productName: i.product_name,
    variantLabel: i.variant_label,
    unitPrice: i.unit_price,
    quantity: i.quantity,
  }));
  const history: OrderStatusEvent[] = [...(r.order_status_history ?? [])]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((h) => ({
      id: h.id,
      fromStatus: h.from_status,
      toStatus: h.to_status,
      note: h.note,
      createdAt: h.created_at,
    }));

  return {
    id: r.id,
    orderNumber: r.order_number,
    customerId: r.customer_id,
    customerName: customer?.full_name ?? null,
    customerWhatsapp: customer?.whatsapp ?? null,
    status: r.status,
    shipRecipient: r.ship_recipient,
    shipPhone: r.ship_phone,
    shipStreet: r.ship_street,
    shipCity: r.ship_city,
    shipPostalCode: r.ship_postal_code,
    shippingRateId: r.shipping_rate_id,
    courier: r.courier,
    courierService: r.courier_service,
    trackingNumber: r.tracking_number,
    note: r.note,
    subtotal: r.subtotal,
    shippingCost: r.shipping_cost,
    total: r.total,
    paymentProofPath: r.payment_proof_path,
    rejectReason: r.reject_reason,
    payBefore: r.pay_before,
    paidAt: r.paid_at,
    shippedAt: r.shipped_at,
    completedAt: r.completed_at,
    createdAt: r.created_at,
    items,
    history,
  };
}

// ---------- Tarif pengiriman ----------

export function useShippingRates() {
  return useQuery({
    queryKey: ['shipping-rates'],
    queryFn: async () => {
      const { data, error } = await db()
        .from('shipping_rates')
        .select('id, zone, courier, service, price, eta_days, is_active')
        .eq('is_active', true)
        .order('price');
      if (error) throw error;
      return (data as ShippingRateRow[]).map(toRate);
    },
  });
}

export function useOwnerShippingRates() {
  return useQuery({
    queryKey: ['owner-shipping-rates'],
    queryFn: async () => {
      const { data, error } = await db()
        .from('shipping_rates')
        .select('id, zone, courier, service, price, eta_days, is_active')
        .order('zone')
        .order('price');
      if (error) throw error;
      return (data as ShippingRateRow[]).map(toRate);
    },
  });
}

export type ShippingRateInput = {
  id?: string;
  zone: string;
  courier: string;
  service: string;
  price: number;
  eta_days: string | null;
  is_active: boolean;
};

export function useSaveShippingRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ShippingRateInput) => {
      const { id, ...row } = input;
      const { error } = id
        ? await db().from('shipping_rates').update(row).eq('id', id)
        : await db().from('shipping_rates').insert(row);
      if (error) throw error;
    },
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['shipping-rates'] }),
      qc.invalidateQueries({ queryKey: ['owner-shipping-rates'] }),
    ]),
  });
}

export function useDeleteShippingRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().from('shipping_rates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['shipping-rates'] }),
      qc.invalidateQueries({ queryKey: ['owner-shipping-rates'] }),
    ]),
  });
}

// ---------- Pesanan pelanggan ----------

export function useMyOrders() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['orders', session?.user.id],
    enabled: !!session && !!supabase,
    queryFn: async () => {
      const { data, error } = await db()
        .from('orders')
        .select(ORDER_SELECT)
        .eq('customer_id', session!.user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as OrderRow[]).map((r) => toOrder(r));
    },
  });
}

export function useOrderDetail(id: string | undefined) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['order', id],
    enabled: !!id && !!session && !!supabase,
    queryFn: async () => {
      const { data, error } = await db()
        .from('orders')
        .select(ORDER_SELECT)
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as unknown as OrderRow;
      let customer: { full_name: string; whatsapp: string | null } | undefined;
      const { data: prof } = await db()
        .from('profiles')
        .select('full_name, whatsapp')
        .eq('id', row.customer_id)
        .maybeSingle();
      if (prof) customer = prof as { full_name: string; whatsapp: string | null };
      return toOrder(row, customer);
    },
  });
}

/** URL sementara (1 jam) untuk menampilkan foto bukti transfer dari bucket private payment-proofs. */
export function usePaymentProofUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['payment-proof-url', path],
    enabled: !!path && !!supabase,
    staleTime: 45 * 60_000,
    queryFn: async () => {
      const { data, error } = await db().storage.from('payment-proofs').createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

/**
 * Checkout: salin keranjang lokal ke tabel cart_items di server, lalu jalankan RPC place_order
 * agar pengecekan dan penguncian stok berlangsung dalam satu transaksi.
 */
export function usePlaceOrder() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      lines: CartLine[];
      addressId: string;
      shippingRateId: string;
      note?: string;
    }) => {
      if (!session) throw new Error('perlu login');
      const valid = input.lines.filter((l) => UUID_RE.test(l.key) && l.quantity > 0);
      if (valid.length === 0) throw new Error('keranjang kosong');
      const uid = session.user.id;

      const { error: delErr } = await db().from('cart_items').delete().eq('user_id', uid);
      if (delErr) throw delErr;

      const { error: insErr } = await db().from('cart_items').insert(
        valid.map((l) => ({ user_id: uid, variant_id: l.key, quantity: l.quantity })),
      );
      if (insErr) throw insErr;

      const { data, error } = await db().rpc('place_order', {
        p_address_id: input.addressId,
        p_shipping_rate_id: input.shippingRateId,
        p_note: input.note?.trim() || null,
      });
      if (error) throw error;
      return data as { id: string; order_number: string };
    },
    onSuccess: () => {
      useCart.getState().clear();
      return Promise.all([
        qc.invalidateQueries({ queryKey: ['orders'] }),
        qc.invalidateQueries({ queryKey: ['owner-orders'] }),
        qc.invalidateQueries({ queryKey: ['products'] }),
        qc.invalidateQueries({ queryKey: ['owner-products'] }),
      ]);
    },
  });
}

/** Perkecil foto bukti transfer ke maks 1600 px lalu unggah ke bucket private payment-proofs. */
export async function uploadPaymentProof(userId: string, orderId: string, uri: string, width: number, height: number) {
  const resize = width >= height ? { width: Math.min(width, 1600) } : { height: Math.min(height, 1600) };
  const out = await manipulateAsync(uri, [{ resize }], { compress: 0.8, format: SaveFormat.JPEG });
  const body = await (await fetch(out.uri)).arrayBuffer();
  const path = `${userId}/${orderId}-${Date.now()}.jpg`;
  const { error } = await db().storage.from('payment-proofs').upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}

export function useSubmitPaymentProof() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, path }: { orderId: string; path: string }) => {
      const { error } = await db().rpc('submit_payment_proof', { p_order_id: orderId, p_path: path });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => Promise.all([
      qc.invalidateQueries({ queryKey: ['order', vars.orderId] }),
      qc.invalidateQueries({ queryKey: ['orders'] }),
      qc.invalidateQueries({ queryKey: ['owner-orders'] }),
      qc.invalidateQueries({ queryKey: ['sales-lines'] }),
    ]),
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      const { error } = await db().rpc('cancel_order', { p_order_id: orderId });
      if (error) throw error;
    },
    onSuccess: (_data, orderId) => Promise.all([
      qc.invalidateQueries({ queryKey: ['order', orderId] }),
      qc.invalidateQueries({ queryKey: ['orders'] }),
      qc.invalidateQueries({ queryKey: ['owner-orders'] }),
      qc.invalidateQueries({ queryKey: ['products'] }),
      qc.invalidateQueries({ queryKey: ['owner-products'] }),
    ]),
  });
}

export function useConfirmReceived() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      const { error } = await db().rpc('confirm_received', { p_order_id: orderId });
      if (error) throw error;
    },
    onSuccess: (_data, orderId) => Promise.all([
      qc.invalidateQueries({ queryKey: ['order', orderId] }),
      qc.invalidateQueries({ queryKey: ['orders'] }),
      qc.invalidateQueries({ queryKey: ['owner-orders'] }),
      qc.invalidateQueries({ queryKey: ['sales-lines'] }),
    ]),
  });
}

// ---------- Panel pesanan pemilik ----------

export function useOwnerOrders(enabled = true) {
  return useQuery({
    queryKey: ['owner-orders'],
    enabled: enabled && !!supabase,
    queryFn: async () => {
      const { data, error } = await db()
        .from('orders')
        .select(ORDER_SELECT)
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      const rows = data as unknown as OrderRow[];
      const ids = [...new Set(rows.map((r) => r.customer_id))];
      const byId = new Map<string, { full_name: string; whatsapp: string | null }>();
      if (ids.length) {
        const { data: profs } = await db().from('profiles').select('id, full_name, whatsapp').in('id', ids);
        (profs ?? []).forEach((p: { id: string; full_name: string; whatsapp: string | null }) => byId.set(p.id, p));
      }
      return rows.map((r) => toOrder(r, byId.get(r.customer_id)));
    },
  });
}

export function useReviewPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, approve, reason }: { orderId: string; approve: boolean; reason?: string }) => {
      const { error } = await db().rpc('review_payment', {
        p_order_id: orderId,
        p_approve: approve,
        p_reason: reason?.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => Promise.all([
      qc.invalidateQueries({ queryKey: ['order', vars.orderId] }),
      qc.invalidateQueries({ queryKey: ['orders'] }),
      qc.invalidateQueries({ queryKey: ['owner-orders'] }),
      qc.invalidateQueries({ queryKey: ['products'] }),
      qc.invalidateQueries({ queryKey: ['owner-products'] }),
      qc.invalidateQueries({ queryKey: ['stock-history'] }),
      qc.invalidateQueries({ queryKey: ['sales-lines'] }),
    ]),
  });
}

export function useAdvanceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, trackingNumber }: { orderId: string; trackingNumber?: string }) => {
      const { error } = await db().rpc('advance_order', {
        p_order_id: orderId,
        p_tracking_number: trackingNumber?.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => Promise.all([
      qc.invalidateQueries({ queryKey: ['order', vars.orderId] }),
      qc.invalidateQueries({ queryKey: ['orders'] }),
      qc.invalidateQueries({ queryKey: ['owner-orders'] }),
      qc.invalidateQueries({ queryKey: ['sales-lines'] }),
    ]),
  });
}

/** Jumlah pesanan yang menunggu tindakan pemilik (cek bayar, proses, atau kirim). */
export function ownerPendingCount(orders: Order[] | undefined): number {
  if (!orders) return 0;
  return orders.filter((o) => ORDER_STATUS_INFO[o.status].ownerAction).length;
}

/** Pesan error pesanan yang jelas bagi pelanggan dan pemilik. */
export function orderError(err: unknown, fallback: string): string {
  const e = err as { message?: string; code?: string } | undefined;
  const msg = e?.message ?? '';
  if (e?.code === '23505') return 'Tarif dengan wilayah, kurir, dan layanan yang sama sudah ada.';
  if (e?.code === '23503') return 'Masih dipakai pesanan lama, nonaktifkan saja daripada dihapus.';
  if (/fetch|network|timeout/i.test(msg)) return 'Koneksi terputus. Periksa internet, lalu coba lagi.';
  if (/^[a-z]/.test(msg) && !/violates|relation|column|syntax|function|permission|schema/.test(msg) && msg.length < 140) {
    return msg.charAt(0).toUpperCase() + msg.slice(1) + '.';
  }
  return fallback;
}
