export const STAGES = [
  'nuevo', 'valido', 'contactado', 'seguimiento_1', 'seguimiento_2', 'seguimiento_3',
  'respondio', 'interesado', 'reunion', 'derivar', 'calificado', 'cliente', 'agotado', 'perdido',
  'opt_out', 'sin_whatsapp', 'invalido', 'revision', 'descartado',
] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<string, string> = {
  nuevo: 'Sin verificar',
  valido: 'Por contactar',
  contactado: 'Contactado',
  seguimiento_1: 'Seguimiento 1',
  seguimiento_2: 'Seguimiento 2',
  seguimiento_3: 'Seguimiento 3',
  respondio: 'Respondió',
  interesado: 'Interesado',
  reunion: 'Reunión',
  derivar: 'Por derivar',
  calificado: 'Calificado',
  cliente: 'Cliente',
  agotado: 'Agotado (sin respuesta)',
  perdido: 'Perdido',
  opt_out: 'Baja',
  sin_whatsapp: 'Sin WhatsApp',
  invalido: 'Número inválido',
  revision: 'Requiere revisión',
  descartado: 'Descartado',
};

/** Etapas del embudo "activo", en orden (para el resumen). */
export const PIPELINE: Stage[] = [
  'nuevo', 'valido', 'contactado', 'seguimiento_1', 'seguimiento_2', 'seguimiento_3',
  'respondio', 'interesado', 'reunion', 'derivar', 'cliente',
];
export const CLOSED: Stage[] = ['agotado', 'perdido', 'opt_out', 'sin_whatsapp', 'invalido', 'revision', 'descartado'];

/** Etapas en las que el sistema todavía puede escribirle al contacto. */
export const ACTIVE_OUTREACH: Stage[] = ['contactado', 'seguimiento_1', 'seguimiento_2'];

/** Conversaciones vivas que requieren decisión/acción de Joaquín. */
export const ATTENTION: Stage[] = ['respondio', 'interesado', 'reunion', 'derivar'];
/** Leads calientes: mostraron interés real o están por cerrar. */
export const HOT: Stage[] = ['interesado', 'reunion', 'derivar'];

/** Tablero del pipeline agrupado por fase. */
export const PHASES: { key: string; label: string; hint: string; tone: string; stages: Stage[] }[] = [
  { key: 'entrada', label: 'Entrada', hint: 'antes del primer mensaje', tone: 'mute', stages: ['nuevo', 'valido'] },
  { key: 'seguimiento', label: 'En seguimiento', hint: 'el sistema trabaja solo — no requiere tu acción', tone: 'info', stages: ['contactado', 'seguimiento_1', 'seguimiento_2', 'seguimiento_3'] },
  { key: 'conversacion', label: 'Conversación · tu atención', hint: 'la IA ya respondió — aquí decides y actúas', tone: 'hot', stages: ['respondio', 'interesado', 'reunion', 'derivar'] },
  { key: 'resultado', label: 'Resultado', hint: 'cómo terminó — revisa ganados y perdidos', tone: 'ok', stages: ['cliente', 'perdido', 'opt_out', 'agotado'] },
  { key: 'fuera', label: 'Fuera de juego', hint: 'no contactables', stages: ['sin_whatsapp', 'invalido', 'revision', 'descartado'], tone: 'mute' },
];

export function stageAfterStep(step: number): Stage {
  return step <= 1 ? 'contactado' : (`seguimiento_${Math.min(step - 1, 3)}` as Stage);
}

export const ACCOUNT_STATUS_LABEL: Record<string, string> = {
  desconectada: 'Desconectada',
  conectando: 'Conectando…',
  activa: 'Activa',
  qr_requerido: 'Requiere QR',
  pausada_auto: 'Pausada (auto)',
  pausada_manual: 'Pausada (manual)',
  baneada: 'Baneada',
};
