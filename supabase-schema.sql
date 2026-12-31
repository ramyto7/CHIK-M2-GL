


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."add_staff"("p_email" "text", "p_full_name" "text", "p_role" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_user_id uuid;
begin
  if public.my_role() is distinct from 'admin' then raise exception 'FORBIDDEN'; end if;
  select id into v_user_id from auth.users where lower(email) = lower(trim(p_email));
  if not found then raise exception 'USER_NOT_FOUND'; end if;
  insert into public.staff (user_id, full_name, role) values (v_user_id, p_full_name, p_role);
end; $$;


ALTER FUNCTION "public"."add_staff"("p_email" "text", "p_full_name" "text", "p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_stock_movement"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  update public.ingredients set stock_qty = stock_qty + new.quantity
   where id = new.ingredient_id;
  return null;
end; $$;


ALTER FUNCTION "public"."apply_stock_movement"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_order"("p_order_id" "uuid", "p_table_number" integer, "p_items" "jsonb", "p_note" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into public.orders (id, table_number, note)
  values (p_order_id, p_table_number, p_note)
  on conflict (id) do nothing;
  if not found then return; end if;         -- double-clic : déjà enregistrée
  perform public.fill_order(p_order_id, p_items);
end; $$;


ALTER FUNCTION "public"."create_order"("p_order_id" "uuid", "p_table_number" integer, "p_items" "jsonb", "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."fill_order"("p_order_id" "uuid", "p_items" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_count int;
begin
  insert into public.order_items (order_id, dish_id, dish_name, unit_price, quantity, note)
  select p_order_id, d.id, d.name, d.price, i.quantity, i.note
  from jsonb_to_recordset(p_items) as i(dish_id uuid, quantity int, note text)
  join public.dishes d on d.id = i.dish_id and d.is_available;
  get diagnostics v_count = row_count;
  if v_count = 0 or v_count <> jsonb_array_length(p_items) then
    raise exception 'DISH_UNAVAILABLE';
  end if;

  if exists (
    select 1
    from public.order_items oi
    join public.dish_ingredients di on di.dish_id = oi.dish_id
    join public.ingredients g       on g.id = di.ingredient_id
    where oi.order_id = p_order_id
    group by g.id
    having sum(di.quantity * oi.quantity) > g.stock_qty
  ) then
    raise exception 'INSUFFICIENT_STOCK';
  end if;

  update public.orders
     set total_amount = (select sum(unit_price * quantity)
                         from public.order_items where order_id = p_order_id)
   where id = p_order_id;
end; $$;


ALTER FUNCTION "public"."fill_order"("p_order_id" "uuid", "p_items" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_order"("p_order_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select jsonb_build_object(
    'order_number', o.order_number, 'table_number', o.table_number,
    'status', o.status, 'total_amount', o.total_amount, 'paid', o.paid_at is not null,
    'items', (select jsonb_agg(jsonb_build_object(
                'dish_name', i.dish_name, 'quantity', i.quantity,
                'unit_price', i.unit_price, 'note', i.note))
              from public.order_items i where i.order_id = o.id))
  from public.orders o where o.id = p_order_id;
$$;


ALTER FUNCTION "public"."get_order"("p_order_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."my_role"() RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select role from public.staff where user_id = auth.uid();
$$;


ALTER FUNCTION "public"."my_role"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."pay_order"("p_order_id" "uuid", "p_method" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if public.my_role() is null or public.my_role() not in ('cashier', 'admin') then
    raise exception 'FORBIDDEN';
  end if;
  if p_method is null then raise exception 'PAYMENT_METHOD_REQUIRED'; end if;

  update public.orders set payment_method = p_method, paid_at = now()
   where id = p_order_id and paid_at is null and status not in ('pending', 'cancelled');
  if not found then raise exception 'ORDER_NOT_PAYABLE'; end if;
end; $$;


ALTER FUNCTION "public"."pay_order"("p_order_id" "uuid", "p_method" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
          RAISE;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_order_status"("p_order_id" "uuid", "p_status" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_order public.orders;
  v_role  text := public.my_role();
  v_ok    boolean;
begin
  if v_role is null then raise exception 'FORBIDDEN'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  v_ok := case v_order.status || ' > ' || p_status
    when 'pending > confirmed'   then v_role in ('waiter', 'admin')
    when 'confirmed > preparing' then v_role in ('kitchen', 'admin')
    when 'preparing > ready'     then v_role in ('kitchen', 'admin')
    when 'ready > served'        then v_role in ('cashier', 'admin')
    when 'pending > cancelled'   then v_role in ('waiter', 'cashier', 'admin')
    when 'confirmed > cancelled' then v_role in ('cashier', 'admin')
    when 'preparing > cancelled' then v_role in ('cashier', 'admin')
    when 'ready > cancelled'     then v_role in ('cashier', 'admin')
    else false
  end;
  if p_status = 'cancelled' and v_order.paid_at is not null then v_ok := false; end if;
  if v_ok is not true then raise exception 'NOT_ALLOWED'; end if;

  -- Confirmée : le stock baisse. Refusé s'il n'en reste plus assez.
  if p_status = 'confirmed' then
    begin
      insert into public.stock_movements (ingredient_id, type, quantity, order_id)
      select di.ingredient_id, 'order', -sum(di.quantity * oi.quantity), p_order_id
      from public.order_items oi
      join public.dish_ingredients di on di.dish_id = oi.dish_id
      where oi.order_id = p_order_id
      group by di.ingredient_id
      order by di.ingredient_id;
    exception when check_violation then     -- stock_qty serait négatif
      raise exception 'INSUFFICIENT_STOCK';
    end;
  end if;

  -- Confirmée puis annulée avant préparation : le stock est rendu.
  if p_status = 'cancelled' and v_order.status = 'confirmed' then
    insert into public.stock_movements (ingredient_id, type, quantity, order_id)
    select ingredient_id, 'order', -quantity, order_id
    from public.stock_movements
    where order_id = p_order_id
    order by ingredient_id;
  end if;

  update public.orders set status = p_status where id = p_order_id;
end; $$;


ALTER FUNCTION "public"."set_order_status"("p_order_id" "uuid", "p_status" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_order"("p_order_id" "uuid", "p_items" "jsonb", "p_table_number" integer DEFAULT NULL::integer) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if public.my_role() is null or public.my_role() not in ('waiter', 'admin') then
    raise exception 'FORBIDDEN';
  end if;
  update public.orders set table_number = coalesce(p_table_number, table_number)
   where id = p_order_id and status = 'pending';
  if not found then raise exception 'ORDER_NOT_EDITABLE'; end if;

  delete from public.order_items where order_id = p_order_id;
  perform public.fill_order(p_order_id, p_items);
end; $$;


ALTER FUNCTION "public"."update_order"("p_order_id" "uuid", "p_items" "jsonb", "p_table_number" integer) OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


ALTER TABLE "public"."categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."orders" (
    "id" "uuid" NOT NULL,
    "order_number" integer NOT NULL,
    "table_number" integer NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "note" "text",
    "total_amount" numeric(10,2) DEFAULT 0 NOT NULL,
    "payment_method" "text",
    "paid_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "orders_payment_method_check" CHECK (("payment_method" = ANY (ARRAY['cash'::"text", 'card'::"text"]))),
    CONSTRAINT "orders_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'confirmed'::"text", 'preparing'::"text", 'ready'::"text", 'served'::"text", 'cancelled'::"text"]))),
    CONSTRAINT "orders_table_number_check" CHECK ((("table_number" >= 1) AND ("table_number" <= 100)))
);


ALTER TABLE "public"."orders" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."daily_sales" WITH ("security_invoker"='true') AS
 SELECT (("paid_at" AT TIME ZONE 'Africa/Algiers'::"text"))::"date" AS "day",
    "count"(*) AS "paid_orders",
    "sum"("total_amount") AS "revenue"
   FROM "public"."orders"
  WHERE (("paid_at" IS NOT NULL) AND ("public"."my_role"() = 'admin'::"text"))
  GROUP BY ((("paid_at" AT TIME ZONE 'Africa/Algiers'::"text"))::"date");


ALTER VIEW "public"."daily_sales" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."dish_ingredients" (
    "dish_id" "uuid" NOT NULL,
    "ingredient_id" "uuid" NOT NULL,
    "quantity" numeric(12,2) NOT NULL,
    CONSTRAINT "dish_ingredients_quantity_check" CHECK (("quantity" > (0)::numeric))
);


ALTER TABLE "public"."dish_ingredients" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."dishes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "price" numeric(10,2) NOT NULL,
    "image_url" "text",
    "is_available" boolean DEFAULT true NOT NULL,
    CONSTRAINT "dishes_price_check" CHECK (("price" >= (0)::numeric))
);


ALTER TABLE "public"."dishes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ingredients" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "unit" "text" NOT NULL,
    "stock_qty" numeric(12,2) DEFAULT 0 NOT NULL,
    "alert_threshold" numeric(12,2) DEFAULT 0 NOT NULL,
    "is_low" boolean GENERATED ALWAYS AS (("stock_qty" <= "alert_threshold")) STORED,
    CONSTRAINT "ingredients_stock_qty_check" CHECK (("stock_qty" >= (0)::numeric))
);


ALTER TABLE "public"."ingredients" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."order_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "dish_id" "uuid",
    "dish_name" "text" NOT NULL,
    "unit_price" numeric(10,2) NOT NULL,
    "quantity" integer NOT NULL,
    "note" "text",
    CONSTRAINT "order_items_quantity_check" CHECK ((("quantity" >= 1) AND ("quantity" <= 50)))
);


ALTER TABLE "public"."order_items" OWNER TO "postgres";


ALTER TABLE "public"."orders" ALTER COLUMN "order_number" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."orders_order_number_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."staff" (
    "user_id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "role" "text" NOT NULL,
    CONSTRAINT "staff_role_check" CHECK (("role" = ANY (ARRAY['admin'::"text", 'waiter'::"text", 'kitchen'::"text", 'cashier'::"text"])))
);


ALTER TABLE "public"."staff" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."stock_movements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ingredient_id" "uuid" NOT NULL,
    "type" "text" NOT NULL,
    "quantity" numeric(12,2) NOT NULL,
    "order_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "stock_movements_check" CHECK ((("type" <> 'restock'::"text") OR ("quantity" > (0)::numeric))),
    CONSTRAINT "stock_movements_check1" CHECK ((("type" <> 'waste'::"text") OR ("quantity" < (0)::numeric))),
    CONSTRAINT "stock_movements_type_check" CHECK (("type" = ANY (ARRAY['restock'::"text", 'waste'::"text", 'order'::"text"])))
);


ALTER TABLE "public"."stock_movements" OWNER TO "postgres";


ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "categories_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."dish_ingredients"
    ADD CONSTRAINT "dish_ingredients_pkey" PRIMARY KEY ("dish_id", "ingredient_id");



ALTER TABLE ONLY "public"."dishes"
    ADD CONSTRAINT "dishes_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."dishes"
    ADD CONSTRAINT "dishes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ingredients"
    ADD CONSTRAINT "ingredients_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."ingredients"
    ADD CONSTRAINT "ingredients_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."stock_movements"
    ADD CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id");



CREATE INDEX "dishes_category_id_idx" ON "public"."dishes" USING "btree" ("category_id");



CREATE INDEX "order_items_order_id_idx" ON "public"."order_items" USING "btree" ("order_id");



CREATE INDEX "orders_status_idx" ON "public"."orders" USING "btree" ("status");



CREATE INDEX "stock_movements_order_id_idx" ON "public"."stock_movements" USING "btree" ("order_id");



CREATE OR REPLACE TRIGGER "apply_stock_movement" AFTER INSERT ON "public"."stock_movements" FOR EACH ROW EXECUTE FUNCTION "public"."apply_stock_movement"();



ALTER TABLE ONLY "public"."dish_ingredients"
    ADD CONSTRAINT "dish_ingredients_dish_id_fkey" FOREIGN KEY ("dish_id") REFERENCES "public"."dishes"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."dish_ingredients"
    ADD CONSTRAINT "dish_ingredients_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."dishes"
    ADD CONSTRAINT "dishes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_dish_id_fkey" FOREIGN KEY ("dish_id") REFERENCES "public"."dishes"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."stock_movements"
    ADD CONSTRAINT "stock_movements_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."stock_movements"
    ADD CONSTRAINT "stock_movements_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE CASCADE;



CREATE POLICY "admin" ON "public"."categories" TO "authenticated" USING (("public"."my_role"() = 'admin'::"text"));



CREATE POLICY "admin" ON "public"."dish_ingredients" TO "authenticated" USING (("public"."my_role"() = 'admin'::"text"));



CREATE POLICY "admin" ON "public"."dishes" TO "authenticated" USING (("public"."my_role"() = 'admin'::"text"));



CREATE POLICY "admin" ON "public"."ingredients" TO "authenticated" USING (("public"."my_role"() = 'admin'::"text"));



CREATE POLICY "admin" ON "public"."staff" FOR DELETE TO "authenticated" USING ((("public"."my_role"() = 'admin'::"text") AND ("user_id" <> "auth"."uid"())));



CREATE POLICY "admin" ON "public"."stock_movements" FOR INSERT TO "authenticated" WITH CHECK ((("public"."my_role"() = 'admin'::"text") AND ("type" = ANY (ARRAY['restock'::"text", 'waste'::"text"]))));



ALTER TABLE "public"."categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."dish_ingredients" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."dishes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ingredients" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."order_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."orders" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "public" ON "public"."categories" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "public" ON "public"."dishes" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "staff" ON "public"."dish_ingredients" FOR SELECT TO "authenticated" USING (("public"."my_role"() IS NOT NULL));



CREATE POLICY "staff" ON "public"."ingredients" FOR SELECT TO "authenticated" USING (("public"."my_role"() IS NOT NULL));



CREATE POLICY "staff" ON "public"."order_items" FOR SELECT TO "authenticated" USING (("public"."my_role"() IS NOT NULL));



CREATE POLICY "staff" ON "public"."orders" FOR SELECT TO "authenticated" USING (("public"."my_role"() IS NOT NULL));



ALTER TABLE "public"."staff" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "staff" ON "public"."staff" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR ("public"."my_role"() = 'admin'::"text")));



CREATE POLICY "staff" ON "public"."stock_movements" FOR SELECT TO "authenticated" USING (("public"."my_role"() IS NOT NULL));



ALTER TABLE "public"."stock_movements" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."add_staff"("p_email" "text", "p_full_name" "text", "p_role" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."add_staff"("p_email" "text", "p_full_name" "text", "p_role" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."add_staff"("p_email" "text", "p_full_name" "text", "p_role" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."apply_stock_movement"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_stock_movement"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_order"("p_order_id" "uuid", "p_table_number" integer, "p_items" "jsonb", "p_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_order"("p_order_id" "uuid", "p_table_number" integer, "p_items" "jsonb", "p_note" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."create_order"("p_order_id" "uuid", "p_table_number" integer, "p_items" "jsonb", "p_note" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."create_order"("p_order_id" "uuid", "p_table_number" integer, "p_items" "jsonb", "p_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."fill_order"("p_order_id" "uuid", "p_items" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."fill_order"("p_order_id" "uuid", "p_items" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_order"("p_order_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_order"("p_order_id" "uuid") TO "service_role";
GRANT ALL ON FUNCTION "public"."get_order"("p_order_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_order"("p_order_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."my_role"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."my_role"() TO "service_role";
GRANT ALL ON FUNCTION "public"."my_role"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."pay_order"("p_order_id" "uuid", "p_method" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."pay_order"("p_order_id" "uuid", "p_method" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."pay_order"("p_order_id" "uuid", "p_method" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."rls_auto_enable"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."set_order_status"("p_order_id" "uuid", "p_status" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_order_status"("p_order_id" "uuid", "p_status" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."set_order_status"("p_order_id" "uuid", "p_status" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_order"("p_order_id" "uuid", "p_items" "jsonb", "p_table_number" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_order"("p_order_id" "uuid", "p_items" "jsonb", "p_table_number" integer) TO "service_role";
GRANT ALL ON FUNCTION "public"."update_order"("p_order_id" "uuid", "p_items" "jsonb", "p_table_number" integer) TO "authenticated";



GRANT ALL ON TABLE "public"."categories" TO "service_role";
GRANT SELECT ON TABLE "public"."categories" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."categories" TO "authenticated";



GRANT ALL ON TABLE "public"."orders" TO "service_role";
GRANT SELECT ON TABLE "public"."orders" TO "authenticated";



GRANT ALL ON TABLE "public"."daily_sales" TO "service_role";
GRANT SELECT ON TABLE "public"."daily_sales" TO "authenticated";



GRANT ALL ON TABLE "public"."dish_ingredients" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."dish_ingredients" TO "authenticated";



GRANT ALL ON TABLE "public"."dishes" TO "service_role";
GRANT SELECT ON TABLE "public"."dishes" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."dishes" TO "authenticated";



GRANT ALL ON TABLE "public"."ingredients" TO "service_role";
GRANT SELECT,DELETE ON TABLE "public"."ingredients" TO "authenticated";



GRANT INSERT("name"),UPDATE("name") ON TABLE "public"."ingredients" TO "authenticated";



GRANT INSERT("unit"),UPDATE("unit") ON TABLE "public"."ingredients" TO "authenticated";



GRANT INSERT("alert_threshold"),UPDATE("alert_threshold") ON TABLE "public"."ingredients" TO "authenticated";



GRANT ALL ON TABLE "public"."order_items" TO "service_role";
GRANT SELECT ON TABLE "public"."order_items" TO "authenticated";



GRANT ALL ON SEQUENCE "public"."orders_order_number_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."orders_order_number_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."orders_order_number_seq" TO "service_role";



GRANT ALL ON TABLE "public"."staff" TO "service_role";
GRANT SELECT,DELETE ON TABLE "public"."staff" TO "authenticated";



GRANT ALL ON TABLE "public"."stock_movements" TO "service_role";
GRANT SELECT ON TABLE "public"."stock_movements" TO "authenticated";



GRANT INSERT("ingredient_id") ON TABLE "public"."stock_movements" TO "authenticated";



GRANT INSERT("type") ON TABLE "public"."stock_movements" TO "authenticated";



GRANT INSERT("quantity") ON TABLE "public"."stock_movements" TO "authenticated";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";







