import { NextResponse } from 'next/server';
import { checkIngestToken, ingestConfigured } from '@/lib/auth';
import { saveDrafts } from '@/lib/importer-db';
import type { BuildResult, ContactDraft, Rejected } from '@/lib/importer';
import { normalizePhone } from '@/lib/phone';
import { parseCampaign } from '@/lib/campaigns';
import { defaultCountry, extraCountries } from '@/lib/env';

export const dynamic = 'force-dynamic';

const countries = () => [...new Set([defaultCountry(), ...extraCountries()])];

type LeadInput = {
  phone?: unknown;
  whatsapp?: unknown;
  name?: unknown;
  first_name?: unknown;
  business_name?: unknown;
  address?: unknown;
  city?: unknown;
  category?: unknown;
  email?: unknown;
  instagram?: unknown;
  facebook?: unknown;
  website?: unknown;
  maps_url?: unknown;
  notes?: unknown;
  extra?: Record<string, unknown>;
};

const str = (v: unknown): string | null => {
  if (v == null) return null;
  const s = String(v).trim();
  return s || null;
};

/**
 * POST /api/leads — ingesta programática de negocios descubiertos.
 * Auth: header `Authorization: Bearer <LEADS_INGEST_TOKEN>`.
 * Body: un lead, un array de leads, o { campaign?, leads: [...] }.
 * Cada lead necesita al menos `phone` (o `whatsapp`) válido y móvil.
 * Reusa el mismo insert que el importador: dedupe por teléfono, los nuevos caen en `nuevo`.
 */
export async function POST(req: Request) {
  if (!checkIngestToken(req.headers.get('authorization'))) {
    return NextResponse.json(
      { error: ingestConfigured() ? 'No autorizado' : 'Ingesta no configurada (falta LEADS_INGEST_TOKEN)' },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const isArray = Array.isArray(body);
  const obj = (!isArray && body && typeof body === 'object' ? (body as Record<string, unknown>) : {});
  const leads: LeadInput[] = isArray
    ? (body as LeadInput[])
    : Array.isArray(obj.leads)
      ? (obj.leads as LeadInput[])
      : [body as LeadInput];

  const campaign = parseCampaign(isArray ? 'web_sales' : obj.campaign ?? 'web_sales');

  const rejected: Rejected[] = [];
  const parsed: ContactDraft[] = [];

  leads.forEach((lead, i) => {
    if (!lead || typeof lead !== 'object') {
      rejected.push({ row: i, reason: 'lead_invalido', raw: [] });
      return;
    }
    const rawPhone = str(lead.phone) ?? str(lead.whatsapp);
    if (!rawPhone) {
      rejected.push({ row: i, reason: 'sin_telefono', raw: [] });
      return;
    }
    const res = normalizePhone(rawPhone, countries());
    if (!res.ok) {
      rejected.push({ row: i, reason: res.reason ?? 'telefono_invalido', raw: [rawPhone] });
      return;
    }
    const extra: Record<string, string> = {};
    if (lead.extra && typeof lead.extra === 'object') {
      for (const [k, v] of Object.entries(lead.extra)) {
        const s = str(v);
        if (s) extra[k] = s;
      }
    }
    parsed.push({
      phone: res.e164,
      name: str(lead.name),
      first_name: str(lead.first_name),
      business_name: str(lead.business_name),
      address: str(lead.address),
      city: str(lead.city),
      category: str(lead.category),
      maps_url: str(lead.maps_url),
      email: str(lead.email),
      instagram: str(lead.instagram),
      facebook: str(lead.facebook),
      website: str(lead.website),
      notes: str(lead.notes),
      extra,
      stage: 'nuevo',
      stage_reason: null,
    });
  });

  // Dedupe dentro del request (Postgres falla si dos filas del mismo insert chocan en ON CONFLICT).
  const byPhone = new Map<string, ContactDraft>();
  for (const d of parsed) {
    const prev = byPhone.get(d.phone);
    if (!prev) {
      byPhone.set(d.phone, d);
      continue;
    }
    for (const k of Object.keys(d) as (keyof ContactDraft)[]) {
      if (k === 'extra') {
        prev.extra = { ...d.extra, ...prev.extra };
      } else if (prev[k] == null && d[k] != null) {
        (prev as Record<string, unknown>)[k] = d[k];
      }
    }
  }
  const drafts = [...byPhone.values()];
  const duplicatesInFile = parsed.length - drafts.length;

  if (!drafts.length) {
    return NextResponse.json(
      { error: 'Ningún lead con teléfono válido', rejected: rejected.slice(0, 500), total: leads.length },
      { status: 400 },
    );
  }

  const built: BuildResult = {
    drafts,
    rejected,
    duplicatesInFile,
    stats: {
      total: leads.length,
      ok: drafts.length,
      needsReview: 0,
      withName: drafts.filter((d) => d.first_name || d.name).length,
      withBusiness: drafts.filter((d) => d.business_name).length,
      withAddress: drafts.filter((d) => d.address).length,
      withSocial: drafts.filter((d) => d.instagram || d.facebook || d.website).length,
    },
  };

  try {
    const filename = `api-leads ${new Date().toISOString().slice(0, 10)}`;
    const saved = await saveDrafts(filename, built, campaign);
    return NextResponse.json({
      ...saved,
      // Señales claras para el agente de descubrimiento:
      added: saved.inserted, // negocios nuevos agregados al embudo
      already: saved.updated, // teléfono ya existía → "contacto ya agregado"
      invalid: rejected.length, // número inválido/fijo/vacío → "no se pudo por el número"
      campaign,
      total: leads.length,
      duplicatesInRequest: duplicatesInFile,
      rejected: rejected.slice(0, 500),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
