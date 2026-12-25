with ranked as (
  select
    id,
    row_number() over (partition by lower(regexp_replace(trim(name), '\s+', ' ', 'g')) order by id) as position
  from menu_items
)
update menu_items
set name = menu_items.name || ' (' || ranked.position || ')'
from ranked
where menu_items.id = ranked.id
  and ranked.position > 1;

create unique index if not exists menu_items_name_key_idx
  on menu_items (lower(regexp_replace(trim(name), '\s+', ' ', 'g')));
