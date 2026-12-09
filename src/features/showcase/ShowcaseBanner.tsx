import { CollectionBanner } from '@/components/CollectionBanner';
import { storeImage, storeImages } from '@/data/images';
import type { Product, Showcase } from '@/data/types';

type Props = { showcase: Showcase; lead?: Product; ctaLabel: string; onPress: () => void };

/** Banner tema bulan: foto banner dari pemilik, atau foto produk unggulan pertama bila belum ada. */
export function ShowcaseBanner({ showcase, lead, ctaLabel, onPress }: Props) {
  const own = storeImage(showcase.bannerPath);
  return (
    <CollectionBanner
      title={showcase.theme}
      subtitle={showcase.description ?? undefined}
      image={own ?? lead?.cardImage ?? storeImages['pembuat-mamaboen']}
      imageAlt={own ? `Banner ${showcase.theme}` : lead ? `Foto ${lead.name}` : 'Pembuat Mamaboen menyimpul tali gelang'}
      ctaLabel={ctaLabel}
      onPress={onPress}
    />
  );
}
