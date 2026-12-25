create table if not exists settings (
  key text primary key,
  value text not null
);

create table if not exists menu_items (
  id serial primary key,
  name text not null,
  description text not null default '',
  category text not null default 'Marmita',
  price_cents integer not null,
  active boolean not null default true,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id serial primary key,
  customer_name text not null,
  phone text not null default '',
  neighborhood text not null default '',
  address text not null default '',
  notes text not null default '',
  payment_method text not null default 'pix',
  paid boolean not null default false,
  status text not null default 'novo',
  delivery_date date not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists order_items (
  id serial primary key,
  order_id integer not null references orders(id),
  menu_item_id integer references menu_items(id),
  name text not null,
  unit_price_cents integer not null,
  quantity integer not null
);

create index if not exists orders_delivery_date_idx on orders (delivery_date);
create index if not exists order_items_order_id_idx on order_items (order_id);

insert into settings (key, value) values
  ('business_name', 'Cozinha da Lapa'),
  ('sample_banner', '1')
on conflict (key) do nothing;

insert into menu_items (name, description, category, price_cents, active, is_sample)
select * from (values
  ('Frango grelhado', 'Arroz, feijão, frango e salada', 'Marmita', 2200, true, true),
  ('Carne de panela', 'Arroz, feijão, carne e legumes', 'Marmita', 2600, true, true),
  ('Vegetariana', 'Arroz integral, grão-de-bico e legumes', 'Marmita', 2000, true, true),
  ('Strogonoff de frango', 'Arroz, batata palha e strogonoff', 'Marmita', 2400, true, true),
  ('Suco de laranja 300 ml', 'Natural, sem açúcar', 'Bebida', 800, true, true),
  ('Pudim', 'Fatia individual', 'Sobremesa', 900, true, true)
) as seed(name, description, category, price_cents, active, is_sample)
where not exists (select 1 from menu_items);

insert into orders (
  customer_name, phone, neighborhood, address, notes, payment_method, paid, status, delivery_date, is_sample
)
select * from (values
  ('Marina Alves', '11987654321', 'Lapa', 'Rua Guaicurus, 420', 'Sem cebola', 'pix', true, 'preparo', (now() at time zone 'America/Sao_Paulo')::date, true),
  ('Rafael Souza', '11976543210', 'Perdizes', 'Rua Cardoso de Almeida, 88', '', 'dinheiro', false, 'novo', (now() at time zone 'America/Sao_Paulo')::date, true),
  ('Clínica Bem Viver', '1133334444', 'Barra Funda', 'Av. Marquês de São Vicente, 1500', 'Entregar na recepção até 12h', 'pix', true, 'saiu', (now() at time zone 'America/Sao_Paulo')::date, true),
  ('João Pedro', '11965432109', 'Lapa', 'Rua Catão, 210', 'Troco para 50', 'dinheiro', false, 'novo', (now() at time zone 'America/Sao_Paulo')::date, true),
  ('Ana Beatriz', '11954321098', 'Pompeia', 'Rua Tavares Bastos, 55', '', 'cartao', true, 'entregue', (now() at time zone 'America/Sao_Paulo')::date, true)
) as seed(customer_name, phone, neighborhood, address, notes, payment_method, paid, status, delivery_date, is_sample)
where not exists (select 1 from orders);

insert into order_items (order_id, menu_item_id, name, unit_price_cents, quantity)
select o.id, m.id, m.name, m.price_cents, v.quantity
from (values
  ('Marina Alves', 'Frango grelhado', 2),
  ('Marina Alves', 'Suco de laranja 300 ml', 2),
  ('Rafael Souza', 'Carne de panela', 1),
  ('Rafael Souza', 'Pudim', 1),
  ('Clínica Bem Viver', 'Frango grelhado', 4),
  ('Clínica Bem Viver', 'Vegetariana', 2),
  ('João Pedro', 'Strogonoff de frango', 1),
  ('Ana Beatriz', 'Vegetariana', 1),
  ('Ana Beatriz', 'Suco de laranja 300 ml', 1)
) as v(customer_name, item_name, quantity)
join orders o on o.customer_name = v.customer_name and o.is_sample = true
join menu_items m on m.name = v.item_name and m.is_sample = true
where not exists (select 1 from order_items);
