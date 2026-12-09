// DIBUAT OTOMATIS oleh scripts/build-catalog.mjs. Jangan diedit manual.
import type { Catalog } from './types';

export const catalog: Catalog = {
  categories: [
  {
    "slug": "gelang-bunga-manik",
    "name": "Gelang Bunga Manik",
    "description": "Bunga dari manik biji, dirangkai satu per satu, dengan rantai penyambung."
  },
  {
    "slug": "gelang-kristal-mutiara",
    "name": "Gelang Kristal & Mutiara",
    "description": "Manik kristal, mutiara, dan batu, dengan kait dan rantai penyambung."
  },
  {
    "slug": "gelang-makrame",
    "name": "Gelang Makramé",
    "description": "Tali disimpul motif bunga, dengan kait putar."
  },
  {
    "slug": "bag-charm-pita",
    "name": "Bag Charm Pita",
    "description": "Pita simpul dengan manik dan rumbai untuk tas."
  },
  {
    "slug": "gantungan-kunci",
    "name": "Gantungan Kunci Karakter",
    "description": "Figur kecil dan simpul tali pada ring warna-warni."
  },
  {
    "slug": "strap-hp-lanyard",
    "name": "Strap HP & Lanyard",
    "description": "Tali gantung HP dan lanyard dari manik dan rajutan."
  }
],
  hiddenCount: 3,
  products: [
    {
      slug: "strap-manik-pastel",
      name: "Strap Manik Pastel",
      category: "strap-hp-lanyard",
      material: "Manik kaca retak, mutiara sintetis, batu chip, charm kupu-kupu dan bunga; kait lobster",
      description: "Strap manik dengan kait lobster, bisa digantung di HP atau tas. Tiap untai dirangkai dengan campuran mutiara, batu chip, dan charm kecil.",
      isActive: true,
      needsRightsCheck: false,
      cardImage: require('../../assets/content/strap-manik-pastel-card.jpg'),
      detailImage: require('../../assets/content/strap-manik-pastel-detail.jpg'),
      variants: [{"label":"Pink Peach","price":25000,"stock":10},{"label":"Lavender Mutiara","price":25000,"stock":10}],
    },
    {
      slug: "gelang-kristal-mutiara-air-tawar",
      name: "Gelang Kristal & Mutiara",
      category: "gelang-kristal-mutiara",
      material: "Manik kristal faceted, mutiara air tawar, rantai penyambung, kait lobster",
      description: "Gelang kristal faceted dengan dua butir mutiara di tengah. Rantai penyambung membuat ukurannya bisa disesuaikan.",
      isActive: true,
      needsRightsCheck: false,
      cardImage: require('../../assets/content/gelang-kristal-mutiara-air-tawar-card.jpg'),
      detailImage: require('../../assets/content/gelang-kristal-mutiara-air-tawar-detail.jpg'),
      variants: [{"label":"Kuning Jingga","price":59999,"stock":10},{"label":"Biru Bening","price":49999,"stock":10}],
    },
    {
      slug: "gelang-bunga-jingga-hijau",
      name: "Gelang Bunga Jingga Hijau",
      category: "gelang-bunga-manik",
      material: "Manik biji (seed bead), manik kristal, rantai penyambung, kait lobster",
      description: "Rangkaian bunga manik biji warna jingga dan hijau, ujung rantai diberi bunga kecil.",
      isActive: true,
      needsRightsCheck: false,
      cardImage: require('../../assets/content/gelang-bunga-jingga-hijau-card.jpg'),
      detailImage: require('../../assets/content/gelang-bunga-jingga-hijau-detail.jpg'),
      variants: [{"label":"Jingga Hijau Tua","price":49999,"stock":5},{"label":"Jingga Kuning","price":49999,"stock":6},{"label":"Jingga Tengah Hitam","price":49999,"stock":2},{"label":"Hijau Mutiara","price":49999,"stock":5},{"label":"Hijau Krem","price":49999,"stock":1}],
    },
    {
      slug: "gelang-daisy-putih",
      name: "Gelang Daisy Putih",
      category: "gelang-bunga-manik",
      material: "Manik biji, manik emas kecil, rantai penyambung, kait lobster",
      description: "Bunga daisy putih yang dirangkai berselang dengan manik hijau. Ringan untuk dipakai sehari-hari.",
      isActive: true,
      needsRightsCheck: false,
      cardImage: require('../../assets/content/gelang-daisy-putih-card.jpg'),
      detailImage: require('../../assets/content/gelang-daisy-putih-detail.jpg'),
      variants: [{"label":"Putih Pink","price":49999,"stock":10},{"label":"Bening Emas","price":49999,"stock":10},{"label":"Putih Kuning","price":49999,"stock":5}],
    },
    {
      slug: "gelang-bunga-kristal",
      name: "Gelang Bunga Kristal",
      category: "gelang-bunga-manik",
      material: "Manik kristal faceted, manik biji, manik emas, rantai penyambung emas",
      description: "Bunga dari manik kristal faceted yang memantulkan cahaya, dengan tengah manik emas.",
      isActive: true,
      needsRightsCheck: false,
      cardImage: require('../../assets/content/gelang-bunga-kristal-card.jpg'),
      detailImage: require('../../assets/content/gelang-bunga-kristal-detail.jpg'),
      variants: [{"label":"Lavender Peach","price":49999,"stock":5},{"label":"Biru Bening","price":49999,"stock":8},{"label":"Merah Putih","price":49999,"stock":1},{"label":"Hitam Peach","price":49999,"stock":2}],
    },
    {
      slug: "gelang-bunga-merah",
      name: "Gelang Bunga Merah",
      category: "gelang-bunga-manik",
      material: "Manik kristal, manik biji, mutiara sintetis, rantai penyambung, kait lobster",
      description: "Seri bunga merah dengan paduan putih, bening, krem, atau mutiara. Beberapa model diberi charm di ujung rantai.",
      isActive: true,
      needsRightsCheck: false,
      cardImage: require('../../assets/content/gelang-bunga-merah-card.jpg'),
      detailImage: require('../../assets/content/gelang-bunga-merah-detail.jpg'),
      variants: [{"label":"Merah Putih","price":49999,"stock":1},{"label":"Merah Bening Rapat","price":49999,"stock":10},{"label":"Merah Bening Spiral","price":49999,"stock":5},{"label":"Merah Krem","price":49999,"stock":2},{"label":"Merah Mutiara","price":49999,"stock":2}],
    },
    {
      slug: "gelang-bunga-pastel",
      name: "Gelang Bunga Pastel",
      category: "gelang-bunga-manik",
      material: "Manik biji, manik kristal kecil, manik emas, rantai penyambung",
      description: "Bunga manik biji warna pastel yang dirangkai berselang dengan manik kristal kecil.",
      isActive: true,
      needsRightsCheck: false,
      cardImage: require('../../assets/content/gelang-bunga-pastel-card.jpg'),
      detailImage: require('../../assets/content/gelang-bunga-pastel-detail.jpg'),
      variants: [{"label":"Biru Putih","price":49999,"stock":1},{"label":"Pink Biru","price":49999,"stock":1},{"label":"Bening Emas","price":49999,"stock":1},{"label":"Lilac Pink","price":49999,"stock":2}],
    },
  ],
};
