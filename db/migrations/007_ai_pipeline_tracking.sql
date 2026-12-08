-- Conteo de mensajes automáticos de WhatsApp Business por contacto (vienen en ráfagas de 1-3).
-- Permite tolerar la ráfaga automática sin que la IA converse con un bot, y sin contarla como respuesta real.
alter table contacts
  add column auto_template_count int not null default 0,
  add column last_template_at timestamptz;
