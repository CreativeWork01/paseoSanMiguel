import frames from "@/content/dishes.generated.json";

/**
 * The seven dishes the page puts together in front of the visitor. Each one is a short
 * video (./source/platos, turned into frames by scripts/extract-dishes.mjs) that starts with an
 * empty plate and ends with the dish.
 *
 * Names and prices are the house menu's (content/menu.ts). `steps` are what lands on the
 * plate, in order, with the second of the video each one arrives: the page lights the
 * name up at that moment.
 */
export type Dish = {
  id: keyof typeof frames.dishes;
  group: "Pupusas" | "Platos" | "Sopas";
  /** The name, in two lines: the second is set in italics. */
  title: string;
  accent: string;
  /** A short name for the row of marks under the stage. */
  short: string;
  note: string;
  price?: string;
  steps: { name: string; at: number }[];
  /**
   * Where the plate is inside the picture, as fractions of the picture: its middle (x, y)
   * and how much of the width it takes. `top` and `bottom` are how far in from those edges
   * the picture fades (less for a dish that reaches the edge of its picture).
   */
  subject: { x: number; y: number; width: number; top: number; bottom?: number };
  alt: string;
};

export const dishes: Dish[] = [
  {
    id: "loroco",
    group: "Pupusas",
    title: "Queso con",
    accent: "Loroco",
    short: "Loroco",
    note: "Cheese and loroco flowers in corn masa, straight off the griddle. The salsa roja and the curtido go on top.",
    price: "$4.49 – $4.99 each",
    steps: [
      { name: "Two off the griddle", at: 1.15 },
      { name: "And a third", at: 2.15 },
      { name: "Salsa roja", at: 3.15 },
      { name: "Curtido", at: 4.15 },
    ],
    subject: { x: 0.5, y: 0.53, width: 0.89, top: 0.1, bottom: 0.1 },
    alt: "Three pupusas on a white plate under red salsa and curtido, the Salvadoran cabbage slaw.",
  },
  {
    id: "revuelta",
    group: "Pupusas",
    title: "Pupusa",
    accent: "Revuelta",
    short: "Revuelta",
    note: "Pork, beans and cheese together: the classic. Stack them as high as you like.",
    price: "$4.49 – $4.99 each",
    steps: [
      { name: "Masa de maíz", at: 0.8 },
      { name: "Queso", at: 1.45 },
      { name: "Chicharrón", at: 2.15 },
      { name: "Frijol", at: 3.1 },
    ],
    subject: { x: 0.5, y: 0.49, width: 0.8, top: 0.04 },
    alt: "A stack of four griddled pupusas with melted cheese and pork running out between them.",
  },
  {
    id: "bagre",
    group: "Platos",
    title: "Bagre",
    accent: "al Mojo",
    short: "Bagre al mojo",
    note: "Filete de bagre al mojo: catfish and shrimp in garlic sauce, with rice, beans and salad.",
    price: "$18.99",
    steps: [
      { name: "Frijoles", at: 0.85 },
      { name: "Arroz", at: 2.1 },
      { name: "Ensalada", at: 3.05 },
      { name: "Bagre y camarones", at: 3.95 },
      { name: "Mojo de ajo", at: 5.4 },
    ],
    subject: { x: 0.5, y: 0.5, width: 0.73, top: 0.11 },
    alt: "A plate of catfish and shrimp in a pale garlic sauce with rice, refried beans, salad and avocado.",
  },
  {
    // TODO(client): this plate is in the video but not on the printed menu we transcribed.
    // Confirm its name and price (it is closest to the Ranchero Especial, without the eggs).
    id: "carne",
    group: "Platos",
    title: "Carne Asada",
    accent: "con Chorizo",
    short: "Carne asada",
    note: "Grilled steak and chorizo over rice, with refried beans, avocado, onion and pico de gallo.",
    steps: [
      { name: "Arroz", at: 0.75 },
      { name: "Frijoles", at: 1.45 },
      { name: "Carne asada", at: 2.45 },
      { name: "Chorizo", at: 3.1 },
      { name: "Ensalada y aguacate", at: 3.75 },
      { name: "Cebolla", at: 4.6 },
      { name: "Pico de gallo", at: 5.15 },
    ],
    subject: { x: 0.51, y: 0.51, width: 0.7, top: 0.11 },
    alt: "Grilled steak and chorizo on rice with refried beans, onion rings, avocado and pico de gallo.",
  },
  {
    id: "mares",
    group: "Sopas",
    title: "Sopa",
    accent: "7 Mares",
    short: "7 Mares",
    note: "Seven seas: the seafood soup, with crab, shrimp and a whole langostino in the broth.",
    price: "$26.99",
    steps: [
      { name: "Caldo", at: 0.25 },
      { name: "Camarón", at: 1.1 },
      { name: "Cangrejo", at: 2.15 },
      { name: "Langostino", at: 3.45 },
      { name: "Cilantro", at: 4.3 },
    ],
    subject: { x: 0.51, y: 0.56, width: 0.57, top: 0.07 },
    alt: "A white bowl of orange seafood soup with crab legs, shrimp and a whole langostino, on a terracotta saucer.",
  },
  {
    id: "patas",
    group: "Sopas",
    title: "Sopa de",
    accent: "Patas",
    short: "Patas",
    note: "Cow’s-foot soup, the Salvadoran menudo, with tripe, yuca and vegetables.",
    price: "$21.99",
    steps: [
      { name: "Caldo", at: 1.15 },
      { name: "Yuca y verduras", at: 2.2 },
      { name: "Pata y panza", at: 2.9 },
      { name: "Cebolla y cilantro", at: 4.7 },
    ],
    subject: { x: 0.5, y: 0.56, width: 0.525, top: 0.16 },
    alt: "A bowl of red cow’s-foot soup with tripe, yuca, carrot and squash, topped with onion and cilantro.",
  },
  {
    id: "res",
    group: "Sopas",
    title: "Sopa de",
    accent: "Res",
    short: "Res",
    note: "Beef rib soup with corn on the cob, potato, carrot, squash and cabbage.",
    price: "$20.99",
    steps: [
      { name: "Caldo", at: 0.45 },
      { name: "Elote", at: 1.1 },
      { name: "Res", at: 1.5 },
      { name: "Papa y zanahoria", at: 2.1 },
      { name: "Repollo", at: 3.1 },
      { name: "Cilantro", at: 4.4 },
    ],
    subject: { x: 0.5, y: 0.49, width: 0.6, top: 0.03 },
    alt: "A bowl of beef soup seen from above, with corn on the cob, potato, carrot, squash, cabbage and cilantro.",
  },
];

export { frames as dishFrames };
