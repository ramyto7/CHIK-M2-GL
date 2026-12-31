-- ============================================================
-- CHIK19 - Complete Menu Population (Existing Schema)
-- Uses ONLY existing tables:
--   public.categories (id, name, position)
--   public.dishes     (id, category_id, name, description, price, image_url, is_available)
-- Idempotent: skips existing categories/dishes by name (ON CONFLICT DO NOTHING).
-- Run in Supabase Dashboard -> SQL Editor.
-- ============================================================

begin;

-- 1. Categories (12 categories ordered by position)
insert into public.categories (name, position) values
  ('Burgers', 1),
  ('Pizzas', 2),
  ('Sandwiches', 3),
  ('Tacos', 4),
  ('Salads', 5),
  ('Pasta', 6),
  ('Main Dishes', 7),
  ('Appetizers', 8),
  ('Desserts', 9),
  ('Hot Drinks', 10),
  ('Cold Drinks', 11),
  ('Fresh Juices', 12)
on conflict (name) do update
  set position = excluded.position;

-- 2. Dishes (~5-7 per category, distinct realistic food photography, DZD pricing)
with cat as (
  select id, name from public.categories
)
insert into public.dishes (category_id, name, description, price, image_url, is_available) values
  -- Burgers
  ((select id from cat where name = 'Burgers'), 'Classic Cheeseburger', 'Juicy grilled beef patty, melted cheddar cheese, crisp lettuce, tomato, pickles, and house sauce on a brioche bun.', 650, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Burgers'), 'Double Cheeseburger', 'Two seared beef patties layered with double cheddar, caramelized onions, pickles, and smoky sauce.', 950, 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Burgers'), 'Chicken Burger', 'Tender grilled chicken breast with cheddar, fresh lettuce, sliced tomato, and creamy garlic mayo.', 650, 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Burgers'), 'Crispy Chicken Burger', 'Golden buttermilk fried chicken fillet, crunchy coleslaw, pickles, and honey-mustard sauce.', 750, 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Burgers'), 'BBQ Beef Burger', 'Char-grilled beef patty glazed with smoky BBQ sauce, crispy onion rings, and melted cheddar.', 850, 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Burgers'), 'Mushroom Swiss Burger', 'Seared beef patty topped with sautéed garlic mushrooms, melted Swiss cheese, and herb aioli.', 900, 'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Burgers'), 'Spicy Burger', 'Beef patty with jalapeños, pepper jack cheese, crisp red onion, and fiery house chili sauce.', 800, 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80', true),

  -- Pizzas
  ((select id from cat where name = 'Pizzas'), 'Margherita', 'Classic San Marzano tomato sauce, fresh mozzarella, sweet basil leaves, and extra-virgin olive oil.', 800, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pizzas'), 'Four Cheese Pizza', 'Rich blend of mozzarella, gorgonzola, parmesan, and emmental on a crisp stone-baked crust.', 1100, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pizzas'), 'Pepperoni Pizza', 'Crispy beef pepperoni, melted mozzarella, tomato sauce, and dried oregano.', 1150, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pizzas'), 'Chicken Pizza', 'Roasted herb chicken, bell peppers, red onions, mozzarella, and tomato sauce.', 1050, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pizzas'), 'Vegetarian Pizza', 'Seasonal grilled vegetables, black olives, cherry tomatoes, mushrooms, and mozzarella.', 950, 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pizzas'), 'Seafood Pizza', 'Garlic shrimp, calamari, tuna, parsley, mozzarella, and zesty tomato base.', 1400, 'https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pizzas'), 'BBQ Chicken Pizza', 'Smoky BBQ sauce base topped with grilled chicken, red onion, sweet corn, and mozzarella.', 1150, 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=800&q=80', true),

  -- Sandwiches
  ((select id from cat where name = 'Sandwiches'), 'Chicken Sandwich', 'Grilled marinated chicken, crisp lettuce, tomato, and herb mayo on toasted artisan bread.', 550, 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Sandwiches'), 'Tuna Sandwich', 'Flaked tuna tossed with lemon, sweet corn, olives, crunchy cucumber, and mayo.', 500, 'https://images.unsplash.com/photo-1554433607-66b5efe9d304?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Sandwiches'), 'Steak Sandwich', 'Seared flank steak slices, melted provolone, sautéed onions, and garlic aioli on warm ciabatta.', 850, 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Sandwiches'), 'Club Sandwich', 'Triple-decker toasted sandwich with grilled chicken, cheese, egg, lettuce, tomato, and fries.', 750, 'https://images.unsplash.com/photo-1567234669003-dce7a7a88821?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Sandwiches'), 'Crispy Chicken Sandwich', 'Crunchy breaded chicken tenders, melted cheddar, pickles, and Algerian spiced sauce.', 650, 'https://images.unsplash.com/photo-1619096252214-ef06c45683e3?auto=format&fit=crop&w=800&q=80', true),

  -- Tacos
  ((select id from cat where name = 'Tacos'), 'Chicken Tacos', 'Grilled chicken strips, crispy fries, creamy cheese sauce, and Algerian sauce wrapped in a toasted tortilla.', 700, 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Tacos'), 'Beef Tacos', 'Seasoned minced beef, melted gruyere cheese sauce, fries, and smoky sauce.', 800, 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Tacos'), 'Mixed Meat Tacos', 'Combination of grilled chicken and spiced beef with golden fries and double cheese sauce.', 900, 'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Tacos'), 'Spicy Tacos', 'Fiery marinated chicken, jalapeños, harissa-mayo blend, fries, and cheddar sauce.', 750, 'https://images.unsplash.com/photo-1613514785940-daed07799d9b?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Tacos'), 'Cheese Tacos', 'Rich four-cheese blend, golden fries, caramelized onions, and creamy herb sauce.', 650, 'https://images.unsplash.com/photo-1552332386-f8dd00dc2f85?auto=format&fit=crop&w=800&q=80', true),

  -- Salads
  ((select id from cat where name = 'Salads'), 'Caesar Salad', 'Crisp romaine lettuce, grilled chicken, shaved parmesan, garlic croutons, and creamy Caesar dressing.', 600, 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Salads'), 'Greek Salad', 'Juicy tomatoes, cucumber, red onion, Kalamata olives, feta cheese, and oregano olive oil.', 550, 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Salads'), 'Chicken Salad', 'Mixed baby greens, herb-grilled chicken, avocado, cherry tomatoes, and honey-mustard dressing.', 700, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Salads'), 'Tuna Salad', 'Fresh greens, flaked tuna, boiled egg, sweet corn, cherry tomatoes, and lemon vinaigrette.', 600, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Salads'), 'Mediterranean Salad', 'Roasted peppers, olives, cucumbers, chickpeas, fresh mint, and citrus olive oil.', 580, 'https://images.unsplash.com/photo-1505253716362-afaea1d3d1af?auto=format&fit=crop&w=800&q=80', true),

  -- Pasta
  ((select id from cat where name = 'Pasta'), 'Spaghetti Bolognese', 'Slow-simmered beef and tomato ragu over al dente spaghetti, topped with parmesan.', 850, 'https://images.unsplash.com/photo-1598866594230-a7c12756260f?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pasta'), 'Carbonara', 'Silky egg and parmesan cream sauce with cracked black pepper and smoked turkey.', 900, 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pasta'), 'Alfredo Pasta', 'Ribbon fettuccine tossed in velvety butter-parmesan cream sauce with fresh parsley.', 950, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pasta'), 'Four Cheese Pasta', 'Penne baked in a decadent sauce of mozzarella, cheddar, gorgonzola, and parmesan.', 950, 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Pasta'), 'Seafood Pasta', 'Linguine with garlic shrimp, calamari, mussels, cherry tomatoes, and white wine herb sauce.', 1450, 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=800&q=80', true),

  -- Main Dishes
  ((select id from cat where name = 'Main Dishes'), 'Grilled Chicken', 'Herb-marinated grilled chicken breast served with roasted potatoes and seasonal vegetables.', 1100, 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Main Dishes'), 'Steak with Fries', 'Char-grilled beef entrecôte with peppercorn sauce, crispy golden fries, and side salad.', 1850, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Main Dishes'), 'Chicken Escalope', 'Breaded golden chicken escalope served with creamy mushroom sauce and rice.', 1050, 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Main Dishes'), 'Mixed Grill', 'Platter of grilled chicken skewers, kofta, merguez, lamb chop, fries, and grilled tomatoes.', 1950, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Main Dishes'), 'Chicken Curry', 'Tender chicken simmered in aromatic coconut curry sauce served with fragrant basmati rice.', 1200, 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Main Dishes'), 'Grilled Fish', 'Fresh sea bream fillet grilled with lemon, garlic, and herbs, served with sautéed greens.', 1650, 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80', true),

  -- Appetizers
  ((select id from cat where name = 'Appetizers'), 'French Fries', 'Double-fried hand-cut golden potatoes lightly seasoned with sea salt.', 300, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Appetizers'), 'Onion Rings', 'Beer-battered crispy onion rings served with smoky dipping sauce.', 400, 'https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Appetizers'), 'Chicken Nuggets', 'Six golden crispy chicken nuggets served with ketchup and honey mustard.', 450, 'https://images.unsplash.com/photo-1562967916-eb82221dfb92?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Appetizers'), 'Mozzarella Sticks', 'Breaded mozzarella sticks fried to a gooey pull, served with warm marinara sauce.', 550, 'https://images.unsplash.com/photo-1531749668029-2db88e4276c7?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Appetizers'), 'Garlic Bread', 'Toasted baguette slices brushed with garlic herb butter and melted mozzarella.', 350, 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Appetizers'), 'Chicken Wings', 'Glazed crispy chicken wings tossed in your choice of BBQ or spicy buffalo sauce.', 650, 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80', true),

  -- Desserts
  ((select id from cat where name = 'Desserts'), 'Tiramisu', 'Classic Italian espresso-soaked ladyfingers layered with mascarpone cream and cocoa.', 450, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Desserts'), 'Chocolate Fondant', 'Warm molten dark chocolate cake served with a scoop of vanilla ice cream.', 550, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Desserts'), 'Cheesecake', 'Creamy baked cheesecake on a buttery biscuit base topped with red berry compote.', 500, 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Desserts'), 'Brownies', 'Fudgy dark chocolate brownie squares finished with sea salt and chocolate drizzle.', 400, 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Desserts'), 'Chocolate Mousse', 'Airy whipped dark chocolate mousse topped with chocolate shavings.', 400, 'https://images.unsplash.com/photo-1541783245831-57d6fb0926d3?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Desserts'), 'Crêpes', 'Thin French crêpe filled with hazelnut chocolate spread, banana, and whipped cream.', 450, 'https://images.unsplash.com/photo-1519676867240-f03562e64548?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Desserts'), 'Ice Cream', 'Three scoops of artisanal gelato: vanilla bean, dark chocolate, and strawberry.', 350, 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?auto=format&fit=crop&w=800&q=80', true),

  -- Hot Drinks
  ((select id from cat where name = 'Hot Drinks'), 'Espresso', 'Rich single-origin arabica espresso shot with velvety golden crema.', 150, 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Hot Drinks'), 'Cappuccino', 'Double espresso balanced with steamed milk and thick micro-foam latte art.', 250, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Hot Drinks'), 'Latte', 'Smooth espresso poured into silky steamed milk with a light foam cap.', 280, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Hot Drinks'), 'Hot Chocolate', 'Creamy Belgian dark chocolate melted into hot milk and topped with marshmallows.', 300, 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Hot Drinks'), 'Tea', 'Aromatic green mint tea steeped fresh with pure cane sugar.', 150, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Hot Drinks'), 'Americano', 'Bold double espresso lengthened with purified hot water.', 200, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80', true),

  -- Cold Drinks
  ((select id from cat where name = 'Cold Drinks'), 'Coca-Cola', 'Ice-cold classic Coca-Cola served with lemon and ice cubes.', 150, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Cold Drinks'), 'Fanta', 'Chilled sparkling orange Fanta served over ice.', 150, 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Cold Drinks'), 'Sprite', 'Crisp lemon-lime Sprite served ice cold with fresh lime.', 150, 'https://images.unsplash.com/photo-1527960471264-932f39eb5846?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Cold Drinks'), 'Iced Coffee', 'Chilled double espresso over crystal ice with cold milk and light caramel.', 350, 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Cold Drinks'), 'Iced Tea', 'House-brewed chilled peach and lemon iced tea with fresh mint.', 250, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Cold Drinks'), 'Milkshake', 'Thick creamy chocolate and vanilla milkshake topped with whipped cream.', 400, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Cold Drinks'), 'Mineral Water', 'Refreshing chilled still mineral water (500 ml).', 80, 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80', true),

  -- Fresh Juices
  ((select id from cat where name = 'Fresh Juices'), 'Orange Juice', '100% freshly squeezed Mitidja oranges served chilled with no added sugar.', 300, 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Fresh Juices'), 'Lemon Juice', 'Pressed lemons with crushed garden mint and lightly chilled water.', 250, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Fresh Juices'), 'Strawberry Juice', 'Sweet blended fresh strawberries served ice cold.', 350, 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Fresh Juices'), 'Mango Juice', 'Velvety tropical mango juice pressed from ripe mangoes.', 400, 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Fresh Juices'), 'Banana Juice', 'Creamy fresh banana blended with chilled milk and a touch of honey.', 300, 'https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=800&q=80', true),
  ((select id from cat where name = 'Fresh Juices'), 'Mixed Fruit Juice', 'Energizing cocktail of orange, mango, strawberry, and banana.', 400, 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=800&q=80', true)
on conflict (name) do nothing;

commit;
