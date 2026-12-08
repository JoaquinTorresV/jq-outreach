-- Pipeline reorganizado: el antiguo "calificado" (que mezclaba reunión, pago y derivaciones)
-- se separa en Interesado / Reunión / Por derivar. Migramos los que ya estaban en 'calificado'
-- según el motivo que dejó la IA; el resto cae a 'reunion' (el caso más común del cajón viejo).
update contacts set stage = case
    when stage_reason in ('otro_canal_ia', 'pago_ia', 'derivacion_ia') then 'derivar'
    when stage_reason = 'interesado_ia' then 'interesado'
    else 'reunion'
  end,
  updated_at = now()
where stage = 'calificado';
