import gardenSalad from "@/assets/images/food/starters/garden-salad.jpg";
import rosemaryFries from "@/assets/images/food/starters/rosemary-fries.jpg";
import margheritaPizza from "@/assets/images/food/pizzas/margherita-pizza.jpg";
import herbChicken from "@/assets/images/food/mains/herb-chicken.jpg";
import alfredoPasta from "@/assets/images/food/mains/alfredo-pasta.jpg";
import mintLemonade from "@/assets/images/food/drinks/mint-lemonade.jpg";

const FALLBACK_FOOD_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f3ede3"/><circle cx="200" cy="200" r="96" fill="#ebe1d2"/><circle cx="200" cy="200" r="72" fill="none" stroke="#b7472a" stroke-opacity="0.28" stroke-width="3"/><path d="M174 162v36a14 14 0 0 0 14 14h2v42m-16-92v28m8-28v28m8-28v28m34-28v92m0-92c14 0 22 14 22 32s-8 24-22 24" fill="none" stroke="#b7472a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
)}`;

const images: Record<string, string> = {
  salad: gardenSalad,
  fries: rosemaryFries,
  pizza: margheritaPizza,
  chicken: herbChicken,
  pasta: alfredoPasta,
  lemonade: mintLemonade,
};

export const imageUrl = (key: string) => images[key] ?? FALLBACK_FOOD_IMAGE;

export function FoodImage({
  imageKey,
  name,
  className = "",
  priority = false,
}: {
  imageKey: string;
  name: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <img
      className={className}
      src={imageUrl(imageKey)}
      alt={name}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
