-- Plans only list what exists. Multiple branches, advanced analytics, sales by staff member and
-- priority support are not built yet, so Business stops advertising them; add them back when
-- they ship. Customer debts already works on every plan, so Starter now says so.
update plans
   set features = array_remove(array_remove(array_remove(array_remove(features,
         'multi_branch'), 'advanced_analytics'), 'employee_reports'), 'priority_support'),
       max_branches = 1
 where code = 'business';

update plans set features = array_append(features, 'customer_debts')
 where code = 'starter' and not ('customer_debts' = any (features));
