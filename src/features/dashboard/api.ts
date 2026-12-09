import { useQuery } from '@tanstack/react-query';

import type { OrderStatus } from '@/data/types';
import { addMonths, currentMonth } from '@/lib/month';
import { supabase } from '@/lib/supabase';

function db() {
  if (!supabase) throw new Error('Alamat server belum diisi.');
  return supabase;
}

export type SalesLine = {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  paidAt: string | null;
  paidDate: string | null;
  productName: string;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  categoryName: string | null;
};

type SalesLineRow = {
  order_id: string;
  order_number: string;
  status: OrderStatus;
  paid_at: string | null;
  paid_date: string | null;
  product_name: string;
  variant_label: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  category_name: string | null;
};

/** Data penjualan dari view sales_lines (hanya pesanan berstatus Dibayar sampai Selesai). */
export function useSalesLines() {
  return useQuery({
    queryKey: ['sales-lines'],
    queryFn: async () => {
      const { data, error } = await db()
        .from('sales_lines')
        .select('order_id, order_number, status, paid_at, paid_date, product_name, variant_label, quantity, unit_price, line_total, category_name')
        .order('paid_at', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return (data as SalesLineRow[]).map((r): SalesLine => ({
        orderId: r.order_id,
        orderNumber: r.order_number,
        status: r.status,
        paidAt: r.paid_at,
        paidDate: r.paid_date,
        productName: r.product_name,
        variantLabel: r.variant_label,
        quantity: r.quantity,
        unitPrice: r.unit_price,
        lineTotal: r.line_total,
        categoryName: r.category_name,
      }));
    },
  });
}

export type DashboardPeriod = 'bulan_ini' | 'bulan_lalu' | 'semua';

export function filterSalesByPeriod(lines: SalesLine[], period: DashboardPeriod, nowMonth = currentMonth()): SalesLine[] {
  if (period === 'semua') return lines;
  const target = period === 'bulan_ini' ? nowMonth : addMonths(nowMonth, -1);
  return lines.filter((l) => (l.paidDate ?? '').slice(0, 7) === target);
}

export type RankedSales = {
  name: string;
  units: number;
  revenue: number;
  share: number;
};

export type SalesSummary = {
  revenue: number;
  orderCount: number;
  unitsSold: number;
  averageOrder: number;
  topProducts: RankedSales[];
  topCategories: RankedSales[];
};

function rankMap(map: Map<string, { units: number; revenue: number }>, limit: number): RankedSales[] {
  const rows = [...map.entries()]
    .map(([name, v]) => ({ name, units: v.units, revenue: v.revenue }))
    .sort((a, b) => b.revenue - a.revenue || b.units - a.units)
    .slice(0, limit);
  const peak = rows[0]?.revenue ?? 0;
  return rows.map((r) => ({ ...r, share: peak > 0 ? r.revenue / peak : 0 }));
}

export function summarizeSales(lines: SalesLine[]): SalesSummary {
  const orderIds = new Set<string>();
  const products = new Map<string, { units: number; revenue: number }>();
  const categories = new Map<string, { units: number; revenue: number }>();
  let revenue = 0;
  let unitsSold = 0;

  for (const l of lines) {
    orderIds.add(l.orderId);
    revenue += l.lineTotal;
    unitsSold += l.quantity;

    const p = products.get(l.productName) ?? { units: 0, revenue: 0 };
    p.units += l.quantity;
    p.revenue += l.lineTotal;
    products.set(l.productName, p);

    const cat = l.categoryName || 'Lainnya';
    const c = categories.get(cat) ?? { units: 0, revenue: 0 };
    c.units += l.quantity;
    c.revenue += l.lineTotal;
    categories.set(cat, c);
  }

  const orderCount = orderIds.size;
  return {
    revenue,
    orderCount,
    unitsSold,
    averageOrder: orderCount > 0 ? Math.round(revenue / orderCount) : 0,
    topProducts: rankMap(products, 5),
    topCategories: rankMap(categories, 6),
  };
}
