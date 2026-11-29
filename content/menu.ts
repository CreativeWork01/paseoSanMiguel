/**
 * The menu, transcribed from the printed in-house menu (photos in ./IMG/Menu, November 2026).
 * Dish names stay in Spanish; descriptions are the menu's own English, lightly tidied
 * (spelling and punctuation only). Prices are in US dollars.
 */
export type MenuItem = {
  name: string;
  /** English gloss or description. */
  note?: string;
  price?: string;
};

export type MenuGroup = { title?: string; items: MenuItem[] };

export type MenuSection = {
  id: string;
  /** English title used on the tab. */
  title: string;
  /** Spanish name shown beside it. */
  spanish: string;
  /** A line under the title, e.g. the price range. */
  intro?: string;
  groups: MenuGroup[];
  footnote?: string;
};

export const menu: MenuSection[] = [
  {
    id: "pupusas",
    title: "Pupusas",
    spanish: "Pupusas",
    intro: "$4.49 – $4.99 each. Made with corn masa, or with rice flour for 45¢ more.",
    groups: [
      {
        items: [
          { name: "Queso", note: "Cheese" },
          { name: "Revuelta", note: "Pork, beans & cheese" },
          { name: "Frijol con Queso", note: "Beans & cheese" },
          { name: "Chicharrón y Queso", note: "Pork & cheese" },
          { name: "Chicharrón", note: "Pork" },
          { name: "Queso con Loroco", note: "Cheese & loroco flowers" },
          { name: "Frijol", note: "Beans" },
          { name: "Espinacas y Queso", note: "Spinach & cheese" },
          { name: "Ayote y Queso", note: "Zucchini & cheese" },
          { name: "Frijol, Queso y Loroco", note: "Beans, cheese & loroco" },
          { name: "Frijol y Chicharrón", note: "Beans & pork" },
          { name: "Jalapeño y Queso", note: "Jalapeño & cheese" },
          { name: "Pollo y Queso", note: "Chicken & cheese" },
          { name: "Carne Asada y Queso", note: "Grilled beef & cheese" },
          { name: "Vegetales y Queso", note: "Vegetables & cheese" },
          { name: "Camarón y Queso", note: "Shrimp & cheese" },
        ],
      },
    ],
  },
  {
    id: "breakfast",
    title: "Breakfast",
    spanish: "Desayunos",
    groups: [
      {
        items: [
          { name: "Plátanos con Todo", note: "Fried plantains, sour cream & refried beans.", price: "11.99" },
          { name: "Huevos con Todo", note: "Eggs, beans, plantains, cream, cheese & avocado.", price: "15.99" },
          { name: "Huevos con Loroco", note: "Eggs with loroco, beans, plantains, sour cream, cheese & avocado.", price: "15.99" },
          { name: "Huevos en Torta", note: "Plain omelet, chorizo, beans, sour cream, cheese & avocado.", price: "15.99" },
          { name: "Casamiento", note: "Plantains, rice & beans, cream, cheese & avocado.", price: "14.99" },
          { name: "Casorio", note: "Rice & beans, eggs, plantains, cream, cheese & avocado.", price: "15.99" },
          { name: "Ranchero Especial", note: "Ranchero eggs, steak, chorizo, rice, beans, cheese & avocado.", price: "18.99" },
          { name: "Jamón a la Plancha", note: "Grilled ham steak, eggs, rice, beans, cheese & avocado.", price: "15.99" },
          { name: "Huevos Rancheros", note: "Ranchero-style eggs, rice, beans, cream, cheese & avocado.", price: "15.99" },
          { name: "Chorizo Asado", note: "Scrambled eggs, chorizo, rice, beans, cream, cheese & avocado.", price: "15.99" },
          { name: "Carne Deshebrada con Huevo", note: "Shredded beef with egg, bell peppers & onions; cream, cheese, rice, beans & avocado.", price: "15.99" },
          { name: "Huevos con Chorizo", note: "Sausage & eggs, rice, beans, cream, cheese & avocado.", price: "15.99" },
        ],
      },
    ],
  },
  {
    id: "seafood",
    title: "Fish & Shrimp",
    spanish: "Mariscos",
    intro: "Every plate comes with rice, beans and salad.",
    groups: [
      {
        items: [
          { name: "Filete a la Plancha", note: "Grilled fish fillet. Spearmint-lemon sauce, add $1.50.", price: "17.99" },
          { name: "Filete Empanizado", note: "Breaded fish fillet.", price: "17.99" },
          { name: "Filete de Bagre al Mojo", note: "Catfish & shrimp in garlic sauce.", price: "18.99" },
          { name: "Mojarra Frita", note: "Fried tilapia. Grilled, al mojo, a la diabla or ranchera, add $1.50.", price: "17.99" },
          { name: "Camarones a la Plancha", note: "Grilled shrimp.", price: "21.99" },
          { name: "Camarones a la Diabla", note: "Spicy shrimp.", price: "21.99" },
          { name: "Camarones Rancheros", note: "Ranchero-style shrimp.", price: "21.99" },
          { name: "Camarones Empanizados", note: "Breaded shrimp.", price: "21.99" },
          { name: "Camarones al Mojo", note: "Shrimp in garlic sauce.", price: "21.99" },
        ],
      },
    ],
  },
  {
    id: "soups",
    title: "Soups",
    spanish: "Sopas",
    groups: [
      {
        items: [
          { name: "7 Mares", note: "Seafood soup.", price: "26.99" },
          { name: "Sopa de Camarones", note: "Shrimp soup.", price: "21.99" },
          { name: "Sopa de Patas", note: "Cow's-foot soup, the Salvadoran menudo.", price: "21.99" },
          { name: "Sopa de Res", note: "Beef rib soup.", price: "20.99" },
          { name: "Sopa de Frijoles con Costilla de Res", note: "Bean soup with beef ribs.", price: "18.99" },
          { name: "Sopa de Gallina", note: "Soup with a grilled half chicken. Not gallina india.", price: "17.99" },
        ],
      },
    ],
  },
  {
    id: "drinks",
    title: "Drinks",
    spanish: "Bebidas",
    groups: [
      {
        title: "Frescos",
        items: [
          { name: "Horchata", price: "4.95" },
          { name: "Ensalada", price: "5.49" },
          { name: "Chan / Chía", price: "4.49" },
          { name: "Guanábana", price: "4.49" },
          { name: "Maracuyá", price: "4.49" },
          { name: "Marañón", price: "4.49" },
          { name: "Tamarindo", price: "4.49" },
          { name: "Jamaica", price: "4.49" },
          { name: "Arrayán", price: "4.49" },
        ],
      },
      {
        title: "Caliente",
        items: [
          { name: "Café", price: "4.49" },
          { name: "Chocolate", price: "5.49" },
          { name: "Leche Hervida y Café", price: "5.49" },
          { name: "Leche con Canela", price: "5.49" },
          { name: "Atol de Elote", price: "6.49" },
          { name: "Té", price: "4.49" },
        ],
      },
      {
        title: "Jugos y Licuados",
        items: [
          { name: "Jugo de Naranja", price: "7.99" },
          { name: "Naranja y Zanahoria", price: "7.99" },
          { name: "Jugo Natural Mixto", price: "7.99" },
          { name: "Licuado de Banana", price: "6.49" },
          { name: "Licuado de Fresa", price: "6.49" },
          { name: "Licuado Banana y Fresa", price: "6.49" },
        ],
      },
      {
        title: "Sodas",
        items: [
          { name: "Coca-Cola ½ L", price: "4.75" },
          { name: "Fanta ½ L", price: "4.75" },
          { name: "Coke", price: "2.95" },
          { name: "Diet Coke", price: "2.95" },
          { name: "Sprite", price: "2.95" },
          { name: "Jarritos", price: "3.99" },
          { name: "Sangría", price: "3.99" },
          { name: "Apple Juice", price: "3.99" },
          { name: "Perrier", price: "3.99" },
        ],
      },
    ],
  },
];

export const menuFootnote =
  "Any change or substitution on a dish has an additional charge. Prices are those printed on the house menu in November 2026 and can change.";
