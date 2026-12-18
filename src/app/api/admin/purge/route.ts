import { NextResponse } from 'next/server';
import Papa from 'papaparse';
import { checkMaintenanceToken, maintenanceConfigured } from '@/lib/auth';
import { one } from '@/lib/db';
import { exportContacts } from '@/lib/queries';

export const dynamic = 'force-dynamic';

// Regla: se conserva todo número ya contactado (step > 0); se borra lo que nunca recibió un mensaje.
const DELETE_WHERE = 'step = 0';

function unauthorized() {
  return NextResponse.json(
    { error: maintenanceConfigured() ? 'No autorizado' : 'Mantenimiento no configurado (falta MAINTENANCE_TOKEN)' },
    { status: 401 },
  );
}

async function counts() {
  const del = await one<{ n: number }>(`select count(*)::int as n from contacts where ${DELETE_WHERE}`);
  const keep = await one<{ n: number }>(`select count(*)::int as n from contacts where not (${DELETE_WHERE})`);
  return { wouldDelete: del?.n ?? 0, keep: keep?.n ?? 0 };
}

/**
 * GET  /api/admin/purge            → conteo dry-run (qué se borraría / qué se conserva).
 * GET  /api/admin/purge?csv=1      → respaldo CSV de TODOS los contactos.
 * Auth: Authorization: Bearer <MAINTENANCE_TOKEN>.
 */
export async function GET(req: Request) {
  if (!checkMaintenanceToken(req.headers.get('authorization'))) return unauthorized();

  if (new URL(req.url).searchParams.get('csv') === '1') {
    const rows = await exportContacts({});
    const csv = '\ufeff' + Papa.unparse(rows);
    return new Response(csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="backup-contactos-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({
    criterio: 'borra step = 0 (nunca contactados), conserva step > 0',
    ...(await counts()),
  });
}

/**
 * POST /api/admin/purge  body { "confirm": true }  → borra los contactos nunca contactados.
 * Sin confirm:true responde el conteo sin borrar nada.
 */
export async function POST(req: Request) {
  if (!checkMaintenanceToken(req.headers.get('authorization'))) return unauthorized();

  let body: { confirm?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    // body vacío → se trata como falta de confirm abajo
  }

  if (body?.confirm !== true) {
    return NextResponse.json(
      { error: 'Falta confirm:true; primero revisa el conteo con GET.', ...(await counts()) },
      { status: 400 },
    );
  }

  const res = await one<{ n: number }>(
    `with d as (delete from contacts where ${DELETE_WHERE} returning 1) select count(*)::int as n from d`,
  );
  return NextResponse.json({ deleted: res?.n ?? 0, ...(await counts()) });
}
