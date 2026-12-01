import { importedBrands, importedProductRecords } from "./imported-products";

export type ProductRecord = {
  id: string;
  name: string;
  categoryId: string;
  brandId?: string;
  model?: string;
  sku?: string;
  subcategory?: string;
  summary: string;
  specs: string[];
  price?: number;
  priceUnit?: string;
};

export const brands = [
  { id: "chint", name: "CHINT" },
  { id: "mora", name: "MORA" },
  ...importedBrands.filter((brand) => !new Set(["chint", "mora"]).has(brand.id)),
];

export const productCategories = [
  { id: "ac-protection", label: "AC Protection" },
  { id: "accessories", label: "Accessories" },
  { id: "dc-protection", label: "DC Protection" },
  { id: "energy-storage", label: "Energy Storage" },
  { id: "hybrid-inverters", label: "Hybrid Inverters" },
  { id: "lithium-batteries", label: "Lithium Batteries" },
  { id: "mounting-structures", label: "Mounting Structures" },
  { id: "solar-inverters", label: "Solar Inverters" },
  { id: "solar-panels", label: "Solar Panels" },
  { id: "vfds", label: "VFDs" },
] as const;

export function getProductCategoryLabel(categoryId: string) {
  return productCategories.find((category) => category.id === categoryId)?.label ?? categoryId;
}

export const productRecords: ProductRecord[] = [
  {
    id: "solar-panels",
    name: "Solar Panels",
    categoryId: "solar-panels",
    summary: "High-efficiency monocrystalline modules built for harsh sunlight.",
    price: 22000,
    priceUnit: "panel",
    specs: [
      "Monocrystalline PERC / N-type cells",
      "Anti-reflective tempered glass",
      "Corrosion-resistant aluminium frame",
    ],
  },
  {
    id: "hybrid-inverter",
    name: "Hybrid Inverter",
    categoryId: "hybrid-inverters",
    summary: "Grid-tied and battery-ready conversion with smart monitoring.",
    price: 185000,
    priceUnit: "unit",
    specs: [
      "Grid-tie + battery hybrid operation",
      "Dual MPPT tracking",
      "App-based performance monitoring",
    ],
  },
  {
    id: "battery-storage",
    name: "Battery Storage",
    categoryId: "energy-storage",
    summary: "Store daytime generation and run through load shedding.",
    price: 280000,
    priceUnit: "unit",
    specs: [
      "Lithium chemistry, modular capacity",
      "Integrated battery management system",
      "Silent wall-mounted installation",
    ],
  },
  {
    id: "mounting-structures",
    name: "Mounting Structures",
    categoryId: "mounting-structures",
    summary: "Engineered structures rated for local wind and roof loads.",
    price: 6000,
    priceUnit: "panel",
    specs: [
      "Hot-dip galvanised / aluminium rails",
      "Wind-load engineered layouts",
      "Roof-safe, leak-proof fixings",
    ],
  },
  {
    id: "chint-nb1-63dc-c20a",
    name: "CHINT NB1-63DC C20A 2-Pole Breaker",
    categoryId: "dc-protection",
    brandId: "chint",
    model: "NB1-63DC C20A",
    summary: "Two-pole DC circuit protection for solar installations.",
    price: 4500,
    priceUnit: "unit",
    specs: ["20A rated current", "Up to 500V DC", "Two-pole overcurrent protection"],
  },
  {
    id: "chint-nb1-63dc-c25a",
    name: "CHINT NB1-63DC C25A 2-Pole Breaker",
    categoryId: "dc-protection",
    brandId: "chint",
    model: "NB1-63DC C25A",
    summary: "Two-pole DC circuit protection for photovoltaic systems.",
    price: 4800,
    priceUnit: "unit",
    specs: ["25A rated current", "Up to 500V DC", "Two-pole overcurrent protection"],
  },
  {
    id: "chint-nb1-63dc-c32a",
    name: "CHINT NB1-63DC C32A 2-Pole Breaker",
    categoryId: "dc-protection",
    brandId: "chint",
    model: "NB1-63DC C32A",
    summary: "Higher-capacity DC circuit protection for solar applications.",
    price: 5200,
    priceUnit: "unit",
    specs: ["32A rated current", "Up to 500V DC", "Two-pole overcurrent protection"],
  },
  {
    id: "chint-nxb-63-c63-single-pole",
    name: "CHINT NXB-63 C63 Single-Pole AC Breaker",
    categoryId: "ac-protection",
    brandId: "chint",
    model: "NXB-63 C63",
    summary: "Compact single-pole AC circuit protection for distribution boards.",
    price: 2200,
    priceUnit: "unit",
    specs: ["63A rated current", "230V AC", "6kA breaking capacity"],
  },
  {
    id: "chint-nxb-63-c63-four-pole",
    name: "CHINT NXB-63 C63 Four-Pole AC Breaker",
    categoryId: "ac-protection",
    brandId: "chint",
    model: "NXB-63 C63",
    summary: "Four-pole AC circuit protection for three-phase installations.",
    price: 12500,
    priceUnit: "unit",
    specs: ["63A rated current", "400V AC", "Four-pole protection"],
  },
  {
    id: "chint-nxb-63-c63-two-pole",
    name: "CHINT NXB-63 C63 Two-Pole AC Breaker",
    categoryId: "ac-protection",
    brandId: "chint",
    model: "NXB-63 C63",
    summary:
      "Two-pole CHINT NXB-63 C63 circuit breaker. Contact us to confirm current availability and pricing.",
    specs: [],
  },
  {
    id: "mora-aes-c63-breakers",
    name: "MORA AES C63 Circuit Breakers",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "AES C63",
    summary:
      "MORA AES C63 circuit breakers. Contact us to confirm the available configuration, pricing and availability.",
    specs: [],
  },
  {
    id: "mora-aes-20dcpv-1000v",
    name: "MORA AES-20DCPV/1000V Surge Protection Device",
    categoryId: "dc-protection",
    brandId: "mora",
    model: "AES-20DCPV/1000V",
    summary:
      "MORA photovoltaic DC surge protection device. Contact us to confirm current availability and pricing.",
    specs: ["1000V DC", "In: 20kA", "Imax: 40kA", "Up: ≤ 4.0kV"],
  },
  {
    id: "mora-smart-10-in-1",
    name: "MORA Smart WiFi 10-in-1 Protection Switch",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "10-in-1 WiFi",
    summary:
      "Smart protection switch with app control, timer and unit-lock features. Contact us to confirm current availability and pricing.",
    specs: ["63A", "WiFi app control", "Overload, overvoltage and earth-leakage protection"],
  },
  {
    id: "mora-ats-100a",
    name: "MORA AES-988 100A 4-Pole Automatic Transfer Switch",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "AES-988-100/4P",
    summary:
      "Four-pole automatic transfer switch for three-phase power changeover. Contact us to confirm current availability and pricing.",
    specs: ["100A", "4-pole", "Automatic transfer"],
  },
  {
    id: "mora-125a-changeover",
    name: "MORA 125A Breaker-Type Changeover Switch",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "125A",
    summary:
      "Manual changeover switch for transferring a load between power sources. Contact us to confirm current availability and pricing.",
    specs: ["125A", "Manual changeover"],
  },
  {
    id: "mora-ats-160a",
    name: "MORA 160A Automatic Transfer Switch",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "160A",
    summary:
      "High-capacity automatic transfer switch for power-source changeover. Contact us to confirm the exact configuration, availability and pricing.",
    specs: ["160A", "Automatic transfer"],
  },
  {
    id: "mora-ac-spd-2-pole",
    name: "MORA 2-Pole AC Surge Protection Device",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "AES-2040",
    summary:
      "Two-pole AC surge protection device for electrical installations. Contact us to confirm current availability and pricing.",
    specs: ["2-pole", "385V AC", "40kA"],
  },
  {
    id: "mora-22mm-led-indicator",
    name: "MORA 22mm LED Panel Indicator",
    categoryId: "accessories",
    brandId: "mora",
    model: "22mm",
    summary:
      "Panel-mount LED indicator lamps for electrical control panels. Contact us to confirm available colours, stock and pricing.",
    specs: ["22mm panel-mount format", "Multiple indicator colours"],
  },
  {
    id: "mora-ac-spd-4-pole",
    name: "MORA 4-Pole AC Surge Protection Device",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "AES-2040",
    summary:
      "Four-pole AC surge protection device for three-phase electrical installations. Contact us to confirm current availability and pricing.",
    specs: ["4-pole", "385V AC"],
  },
  {
    id: "mora-63a-elcb-2-pole",
    name: "MORA 63A 2-Pole ELCB",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "63A 2P",
    summary:
      "Two-pole earth-leakage circuit breaker for residual-current protection. Contact us to confirm current availability and pricing.",
    specs: ["63A", "2-pole", "Earth-leakage protection"],
  },
  {
    id: "mora-aes-988-63a-changeover",
    name: "MORA AES-988 63A 2-Pole Changeover Breaker",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "AES-988-63/2P",
    summary:
      "Two-pole AC changeover breaker for switching between power sources. Contact us to confirm current availability and pricing.",
    specs: ["63A", "2-pole", "AC changeover"],
  },
  {
    id: "mora-aes-dc-c63-breaker",
    name: "MORA AES-DC C63 DC Circuit Breaker",
    categoryId: "dc-protection",
    brandId: "mora",
    model: "AES-DC C63",
    summary:
      "DC circuit breaker for solar and battery installations. Contact us to confirm the exact voltage, availability and pricing.",
    specs: ["63A", "DC circuit protection"],
  },
  {
    id: "mora-afs-125-dc-c125-breaker",
    name: "MORA AFS-125-DC C125 DC Circuit Breaker",
    categoryId: "dc-protection",
    brandId: "mora",
    model: "AFS-125-DC C125",
    summary:
      "High-current DC circuit breaker for solar and battery applications. Contact us to confirm the exact voltage, availability and pricing.",
    specs: ["125A", "DC circuit protection"],
  },
  {
    id: "mora-current-voltage-display",
    name: "MORA Real-Time Current and Voltage Display",
    categoryId: "accessories",
    brandId: "mora",
    model: "Current and Voltage Display",
    summary:
      "Digital panel meter for monitoring current and voltage. Contact us to confirm measurement range, availability and pricing.",
    specs: ["Real-time current display", "Real-time voltage display"],
  },
  {
    id: "mora-digital-time-switch",
    name: "MORA Digital Time Switch",
    categoryId: "accessories",
    brandId: "mora",
    model: "Digital Time Switch",
    summary:
      "Programmable digital timer switch for scheduled control of electrical loads. Contact us to confirm availability and pricing.",
    specs: ["Digital timer", "DIN-rail format"],
  },
  {
    id: "mora-fire-extinguisher-ball",
    name: "MORA Fire Extinguisher Ball",
    categoryId: "accessories",
    brandId: "mora",
    model: "Fire Extinguisher Ball",
    summary:
      "Fire-suppression ball for fire-safety applications. Contact us to confirm availability and pricing.",
    specs: ["Fire-suppression product"],
  },
  {
    id: "mora-fire-extinguisher-device",
    name: "MORA Heat Aerosol Fire Extinguishing Device",
    categoryId: "accessories",
    brandId: "mora",
    model: "QRR0.01G",
    summary:
      "Automatic heat-aerosol fire-suppression device for electrical enclosures. Contact us to confirm availability and pricing.",
    specs: ["Model QRR0.01G", "Automatic aerosol fire suppression"],
  },
  {
    id: "mora-grand-aes-968-meter",
    name: "MORA Grand AES-968 Digital Meter",
    categoryId: "accessories",
    brandId: "mora",
    model: "AES-968",
    summary:
      "Digital panel meter for monitoring electrical system readings. Contact us to confirm the exact functions, availability and pricing.",
    specs: ["Digital display", "Panel-mount format"],
  },
  {
    id: "mora-4-pole-mccb",
    name: "MORA 4-Pole Molded Case Circuit Breaker",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "MCCB 4P",
    summary:
      "Four-pole molded case circuit breaker for three-phase distribution. Contact us to confirm the current rating, availability and pricing.",
    specs: ["4-pole", "Molded case circuit breaker"],
  },
  {
    id: "mora-988-103b-100a-mccb",
    name: "MORA 988-103B 100A 3-Pole MCCB",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "988-103B",
    summary:
      "Three-pole molded case circuit breaker for AC distribution. Contact us to confirm current availability and pricing.",
    specs: ["100A", "3-pole", "AC molded case circuit breaker"],
  },
  {
    id: "mora-aes125n-dc-mccb",
    name: "MORA AES125N 2-Pole DC MCCB",
    categoryId: "dc-protection",
    brandId: "mora",
    model: "AES125N",
    summary:
      "Two-pole molded case DC breaker for solar panels and battery systems. Contact us to confirm current availability and pricing.",
    specs: ["2-pole", "DC molded case circuit breaker"],
  },
  {
    id: "mora-ats",
    name: "MORA Automatic Transfer Switch",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "MORA ATS",
    summary:
      "Automatic transfer switch for changing between power sources. Contact us to confirm its current rating, availability and pricing.",
    specs: ["Automatic transfer", "Power-source changeover"],
  },
  {
    id: "mora-changeover-relay-120a",
    name: "MORA 120A Changeover Power Relay",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "120A",
    summary:
      "Single-phase power changeover relay with copper contacts. Contact us to confirm current availability and pricing.",
    specs: ["120A", "220V single-phase", "Copper contacts"],
  },
  {
    id: "mora-sub-meter-4-pole",
    name: "MORA 4-Pole Digital Sub-Meter",
    categoryId: "accessories",
    brandId: "mora",
    model: "4-pole",
    summary:
      "DIN-rail digital energy sub-meter for three-phase installations. Contact us to confirm availability and pricing.",
    specs: ["4-pole", "Three-phase energy metering", "DIN-rail format"],
  },
  {
    id: "mora-mini-digital-meter",
    name: "MORA Mini Digital Voltage and Current Meter",
    categoryId: "accessories",
    brandId: "mora",
    model: "Mini Digital Meter",
    summary:
      "Compact digital meter for displaying electrical voltage and current. Contact us to confirm availability and pricing.",
    specs: ["Voltage display", "Current display"],
  },
  {
    id: "mora-pg-gland",
    name: "MORA PG Cable Gland Set",
    categoryId: "accessories",
    brandId: "mora",
    model: "PG",
    summary:
      "Cable glands for securing and protecting cable entries. Contact us to confirm available sizes, stock and pricing.",
    specs: ["Multiple gland sizes"],
  },
  {
    id: "mora-rego-5351390-mccb",
    name: "MORA REGO 5351390 Molded Case Circuit Breaker",
    categoryId: "ac-protection",
    brandId: "mora",
    model: "5351390",
    summary:
      "Molded case circuit breaker for electrical distribution. Contact us to confirm its current rating, availability and pricing.",
    specs: ["Molded case circuit breaker"],
  },
  ...importedProductRecords,
];
