import {
  Beef,
  CakeSlice,
  Citrus,
  Coffee,
  CupSoda,
  Flame,
  Grid2X2,
  Leaf,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  Utensils,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Beef,
  Pizza,
  Sandwich,
  Flame,
  Salad,
  Leaf,
  UtensilsCrossed,
  Utensils,
  Soup,
  CakeSlice,
  Coffee,
  CupSoda,
  Citrus,
  Grid2X2,
};

export function CategoryIcon({ name, size = 18 }: { name?: string | null; size?: number }) {
  const Icon = (name && ICON_MAP[name]) || Utensils;
  return <Icon size={size} aria-hidden="true" />;
}
