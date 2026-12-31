type Food = {
  id: number;
  name: string;
  description: string;
  category: string;
  price: number;
  available: boolean;
  special: boolean;
  image_key: string;
  tag: string | null;
};

export const MOCK_MENU: Food[] = [
  {
    id: 1,
    name: "Signature CHIK Smash Burger",
    description:
      "Double seared beef patties, aged cheddar, caramelized onions, house pickles, and smoky CHIK sauce on a toasted brioche bun.",
    category: "Burgers",
    price: 1250,
    available: true,
    special: true,
    image_key: "burger",
    tag: "BESTSELLER",
  },
  {
    id: 2,
    name: "Wood-Fired Margherita",
    description:
      "San Marzano tomato sauce, fresh fior di latte mozzarella, sweet basil leaves, and cold-pressed olive oil.",
    category: "Pizzas",
    price: 1400,
    available: true,
    special: true,
    image_key: "pizza",
    tag: "VEGETARIAN",
  },
  {
    id: 3,
    name: "Crispy Herb Chicken Plate",
    description:
      "Golden buttermilk-marinated chicken breast served with roasted garlic jus and seasonal greens.",
    category: "Main courses",
    price: 1650,
    available: true,
    special: false,
    image_key: "chicken",
    tag: "CHEF'S PICK",
  },
  {
    id: 4,
    name: "Truffle Alfredo Tagliatelle",
    description:
      "Fresh ribbon pasta tossed in a velvety parmesan cream sauce with cracked black pepper and thyme.",
    category: "Main courses",
    price: 1500,
    available: true,
    special: false,
    image_key: "pasta",
    tag: "VEGETARIAN",
  },
  {
    id: 5,
    name: "Garden Harvest Salad",
    description:
      "Crisp baby greens, cherry tomatoes, cucumber, toasted seeds, and bright lemon-herb vinaigrette.",
    category: "Starters",
    price: 750,
    available: true,
    special: false,
    image_key: "salad",
    tag: "VEGETARIAN",
  },
  {
    id: 6,
    name: "Crispy Rosemary Fries",
    description:
      "Hand-cut skin-on potatoes fried twice for extra crunch, dusted with sea salt and rosemary.",
    category: "Starters",
    price: 500,
    available: true,
    special: false,
    image_key: "fries",
    tag: "VEGETARIAN",
  },
  {
    id: 7,
    name: "Warm Fudge Brownie",
    description:
      "Rich dark chocolate brownie with a molten center, flaky sea salt, and vanilla bean cream.",
    category: "Desserts",
    price: 650,
    available: true,
    special: false,
    image_key: "brownie",
    tag: null,
  },
  {
    id: 8,
    name: "Fresh Mint Lemonade",
    description: "Pressed lemons, crushed garden mint, and lightly sparkling chilled water.",
    category: "Drinks",
    price: 400,
    available: true,
    special: false,
    image_key: "lemonade",
    tag: "REFRESHING",
  },
  {
    id: 9,
    name: "Smoked Brisket Platter",
    description:
      "Slow-braised beef brisket glazed in house barbecue reduction with charred corn and slaw.",
    category: "Main courses",
    price: 1950,
    available: false,
    special: false,
    image_key: "feature",
    tag: null,
  },
];

export const MOCK_TABLES: Record<string, { id: number; number: number }> = {
  "chik-table-1": { id: 1, number: 1 },
  "chik-table-2": { id: 2, number: 2 },
  "chik-table-5": { id: 5, number: 5 },
  "chik-table-12": { id: 12, number: 12 },
};
