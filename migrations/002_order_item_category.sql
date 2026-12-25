alter table order_items add column if not exists category text not null default 'Outros';

update order_items
set category = menu_items.category
from menu_items
where order_items.menu_item_id = menu_items.id
  and order_items.category = 'Outros';
