-- ============================================================
-- CHIK19 - Seed Data: 12 Categories, Realistic Dishes, Tables, Plat du jour
-- ============================================================

begin;

-- 1. Categories (12 required categories)
insert into public.categories (name, slug, icon, image_url, position, is_active) values
  ('Burgers', 'burgers', 'Beef', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80', 1, true),
  ('Pizzas', 'pizzas', 'Pizza', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80', 2, true),
  ('Sandwiches', 'sandwiches', 'Sandwich', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80', 3, true),
  ('Tacos', 'tacos', 'Flame', 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=600&q=80', 4, true),
  ('Salads', 'salads', 'Salad', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80', 5, true),
  ('Pasta', 'pasta', 'UtensilsCrossed', 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80', 6, true),
  ('Main Dishes', 'main-dishes', 'Utensils', 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80', 7, true),
  ('Appetizers', 'appetizers', 'Soup', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80', 8, true),
  ('Desserts', 'desserts', 'CakeSlice', 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=600&q=80', 9, true),
  ('Hot Drinks', 'hot-drinks', 'Coffee', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80', 10, true),
  ('Cold Drinks', 'cold-drinks', 'CupSoda', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80', 11, true),
  ('Fresh Juices', 'fresh-juices', 'Citrus', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=600&q=80', 12, true)
on conflict (slug) do nothing;

-- 2. Products across all 12 categories (prices in DZD)
with cat as (
  select id, slug from public.categories
)
insert into public.products (category_id, name, description, price, image_url, is_available, ingredients, prep_time_minutes, tag)
values
  -- Burgers
  ((select id from cat where slug = 'burgers'), 'Signature CHIK Smash Burger', 'Double seared beef patties, aged cheddar, caramelized onions, house pickles, and smoky CHIK sauce on a toasted brioche bun.', 1250, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', true, array['Beef patty', 'Aged cheddar', 'Brioche bun', 'Caramelized onions', 'CHIK sauce'], 15, 'BESTSELLER'),
  ((select id from cat where slug = 'burgers'), 'Crispy Chicken Brioche Burger', 'Buttermilk-fried chicken breast, crunchy slaw, pickles, and spicy honey-mustard mayo.', 1100, 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80', true, array['Crispy chicken', 'Brioche bun', 'Coleslaw', 'Pickles', 'Honey mustard'], 14, 'POPULAR'),
  -- Pizzas
  ((select id from cat where slug = 'pizzas'), 'Wood-Fired Margherita', 'San Marzano tomato sauce, fresh fior di latte mozzarella, sweet basil leaves, and cold-pressed olive oil.', 1400, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80', true, array['San Marzano tomato', 'Fior di latte', 'Fresh basil', 'Olive oil'], 18, 'VEGETARIAN'),
  ((select id from cat where slug = 'pizzas'), 'Pepperoni & Honey Pizza', 'Crispy beef pepperoni, mozzarella, oregano, and a drizzle of chili-infused blossom honey.', 1650, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80', true, array['Beef pepperoni', 'Mozzarella', 'Tomato sauce', 'Chili honey'], 18, 'SPICY'),
  -- Sandwiches
  ((select id from cat where slug = 'sandwiches'), 'Grilled Steak Ciabatta', 'Sliced marinated flank steak, melted provolone, roasted peppers, and herb aioli on warm ciabatta.', 1150, 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80', true, array['Flank steak', 'Provolone', 'Ciabatta', 'Roasted peppers', 'Herb aioli'], 12, null),
  -- Tacos
  ((select id from cat where slug = 'tacos'), 'CHIK French Tacos XL', 'Grilled chicken tenders, crispy fries, rich gruyere cheese sauce, and Algerian-style spiced mayo wrapped and pressed.', 950, 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80', true, array['Grilled chicken', 'Fries', 'Cheese sauce', 'Tortilla'], 12, 'BESTSELLER'),
  -- Salads
  ((select id from cat where slug = 'salads'), 'Garden Harvest Salad', 'Crisp baby greens, cherry tomatoes, cucumber, toasted seeds, and bright lemon-herb vinaigrette.', 750, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80', true, array['Baby greens', 'Cherry tomatoes', 'Cucumber', 'Toasted seeds', 'Lemon vinaigrette'], 8, 'VEGETARIAN'),
  ((select id from cat where slug = 'salads'), 'Classic Chicken Caesar', 'Romaine hearts, grilled herb chicken, shaved parmesan, garlic croutons, and creamy Caesar dressing.', 1050, 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=800&q=80', true, array['Romaine', 'Grilled chicken', 'Parmesan', 'Croutons', 'Caesar dressing'], 10, null),
  -- Pasta
  ((select id from cat where slug = 'pasta'), 'Truffle Alfredo Tagliatelle', 'Fresh ribbon pasta tossed in a velvety parmesan cream sauce with cracked black pepper and thyme.', 1500, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80', true, array['Tagliatelle', 'Parmesan cream', 'Black pepper', 'Thyme'], 16, 'VEGETARIAN'),
  -- Main Dishes
  ((select id from cat where slug = 'main-dishes'), 'Crispy Herb Chicken Plate', 'Golden buttermilk-marinated chicken breast served with roasted garlic jus and seasonal greens.', 1650, 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=800&q=80', true, array['Chicken breast', 'Garlic jus', 'Seasonal greens', 'Herbs'], 22, 'CHEF''S PICK'),
  ((select id from cat where slug = 'main-dishes'), 'Grilled Ribeye Steak', 'Char-grilled 280g beef ribeye with rosemary butter, mashed potatoes, and peppercorn sauce.', 2400, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', true, array['Beef ribeye', 'Rosemary butter', 'Mashed potatoes', 'Peppercorn sauce'], 25, null),
  -- Appetizers
  ((select id from cat where slug = 'appetizers'), 'Crispy Rosemary Fries', 'Hand-cut skin-on potatoes fried twice for extra crunch, dusted with sea salt and rosemary.', 500, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80', true, array['Potatoes', 'Rosemary', 'Sea salt'], 10, 'VEGETARIAN'),
  ((select id from cat where slug = 'appetizers'), 'Golden Mozzarella Sticks', 'Breaded mozzarella sticks fried crisp, served with warm marinara dip.', 650, 'https://images.unsplash.com/photo-1531749668029-2db88e4276c7?auto=format&fit=crop&w=800&q=80', true, array['Mozzarella', 'Herb breadcrumbs', 'Marinara sauce'], 9, 'VEGETARIAN'),
  -- Desserts
  ((select id from cat where slug = 'desserts'), 'Warm Fudge Brownie', 'Rich dark chocolate brownie with a molten center, flaky sea salt, and vanilla bean cream.', 650, 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=800&q=80', true, array['Dark chocolate', 'Sea salt', 'Vanilla cream'], 8, null),
  ((select id from cat where slug = 'desserts'), 'Classic Tiramisu', 'Espresso-soaked ladyfingers layered with whipped mascarpone cream and Dutch cocoa.', 750, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80', true, array['Mascarpone', 'Espresso', 'Ladyfingers', 'Cocoa'], 5, null),
  -- Hot Drinks
  ((select id from cat where slug = 'hot-drinks'), 'Velvet Cappuccino', 'Double-shot arabica espresso topped with micro-steamed milk foam and cocoa dust.', 350, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80', true, array['Arabica espresso', 'Steamed milk'], 4, null),
  ((select id from cat where slug = 'hot-drinks'), 'Moroccan Mint Tea', 'Traditional green tea steeped with fresh garden mint leaves and pure cane sugar.', 250, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80', true, array['Green tea', 'Fresh mint', 'Cane sugar'], 5, 'REFRESHING'),
  -- Cold Drinks
  ((select id from cat where slug = 'cold-drinks'), 'Iced Caramel Latte', 'Chilled double espresso over crystal ice with cold milk and house caramel.', 450, 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80', true, array['Espresso', 'Cold milk', 'Caramel', 'Ice'], 4, null),
  ((select id from cat where slug = 'cold-drinks'), 'Sparkling Mint Lemonade', 'Pressed lemons, crushed garden mint, and lightly sparkling chilled water.', 400, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80', true, array['Fresh lemon', 'Garden mint', 'Sparkling water'], 4, 'REFRESHING'),
  -- Fresh Juices
  ((select id from cat where slug = 'fresh-juices'), 'Freshly Squeezed Orange Juice', '100% cold-pressed Mitidja oranges served chilled with no added sugar.', 450, 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=800&q=80', true, array['Fresh oranges'], 4, '100% NATURAL'),
  ((select id from cat where slug = 'fresh-juices'), 'Strawberry Banana Smoothie', 'Blended seasonal strawberries, ripe banana, and chilled yogurt.', 550, 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80', true, array['Strawberries', 'Banana', 'Yogurt'], 5, '100% NATURAL')
on conflict (name) do nothing;

-- 3. Restaurant Tables (1..12)
insert into public.tables (table_number, label, is_active)
select n, 'Table ' || n, true
from generate_series(1, 12) as n
on conflict (table_number) do nothing;

-- 4. Active Plat du jour
insert into public.daily_specials (product_id, title, description, special_price, is_active)
select
  id,
  'Plat du jour — Chef''s Crispy Herb Chicken',
  'Today only: our signature buttermilk-marinated chicken plate served with roasted garlic jus and fresh greens.',
  1450,
  true
from public.products
where name = 'Crispy Herb Chicken Plate'
  and not exists (select 1 from public.daily_specials where is_active = true);

commit;
