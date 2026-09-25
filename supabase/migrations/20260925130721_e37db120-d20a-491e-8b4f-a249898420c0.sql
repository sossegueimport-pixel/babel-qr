INSERT INTO public.plans (code, name, kind, monthly_minutes, duration_hours, sort_order, active, featured)
SELECT v.code, v.name, 'pass', v.minutes, 87600, v.sort, true, v.featured
FROM (VALUES
  ('pkg_100','Pequeno',100,10,false),
  ('pkg_300','Médio',300,20,true),
  ('pkg_500','Grande',500,30,false),
  ('pkg_1000','Volume',1000,40,false)
) AS v(code,name,minutes,sort,featured)
WHERE NOT EXISTS (SELECT 1 FROM public.plans p WHERE p.code = v.code);

INSERT INTO public.plan_prices (plan_id, country, currency, amount_cents, provider, active)
SELECT p.id, 'BR', 'BRL', v.cents, 'efi', true
FROM (VALUES ('pkg_100',3000),('pkg_300',8100),('pkg_500',12000),('pkg_1000',21000)) AS v(code,cents)
JOIN public.plans p ON p.code = v.code
WHERE NOT EXISTS (SELECT 1 FROM public.plan_prices pp WHERE pp.plan_id = p.id AND pp.country = 'BR');