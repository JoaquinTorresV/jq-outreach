import { correctContactPhone } from '@/app/actions';
import AutoRefresh from '@/components/AutoRefresh';
import Flash from '@/components/Flash';
import { Badge, Card, PageHeader } from '@/components/ui';
import { contactLabel } from '@/lib/format';
import { getPhonesToFix } from '@/lib/queries';

function reasonLabel(stage: string, reason: string | null) {
  if (stage === 'sin_whatsapp') return { text: 'No tiene WhatsApp', tone: 'mute' as const };
  if (stage === 'invalido' || reason === 'telefono_invalido') return { text: 'Número inválido', tone: 'bad' as const };
  if (reason === 'telefono_fijo') return { text: 'Teléfono fijo', tone: 'warn' as const };
  return { text: 'Revisar número', tone: 'warn' as const };
}

export default async function Telefonos({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const rows = await getPhonesToFix();
  return (
    <>
      <AutoRefresh seconds={20} />
      <PageHeader title="Teléfonos por corregir" sub={`${rows.length} número(s) que WhatsApp no acepta. Corrige aquí y el sistema los vuelve a verificar solo; al quedar válidos salen de esta lista y entran al embudo.`} />
      <Flash msg={msg} />
      {rows.length === 0 ? (
        <Card><p className="empty">No hay teléfonos por corregir. 🎉</p></Card>
      ) : (
        <Card>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Contacto</th><th>Motivo</th><th>Corregir número (con código de país)</th></tr></thead>
              <tbody>
                {rows.map((r: any) => {
                  const rl = reasonLabel(r.stage, r.stage_reason);
                  const ref = [r.address || r.city, r.instagram, r.website].filter(Boolean).join(' · ');
                  return (
                    <tr key={r.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{contactLabel(r)}</div>
                        {ref ? <div className="muted small">{ref}</div> : null}
                        {r.maps_url ? <a className="small" href={r.maps_url} target="_blank" rel="noreferrer">Ver en Google Maps ↗</a> : null}
                      </td>
                      <td><Badge tone={rl.tone}>{rl.text}</Badge></td>
                      <td style={{ minWidth: 260 }}>
                        <form action={correctContactPhone} className="form-row" style={{ alignItems: 'center' }}>
                          <input type="hidden" name="contact_id" value={r.id} />
                          <input type="hidden" name="return" value="/telefonos" />
                          <input name="phone" defaultValue={r.phone} inputMode="numeric" placeholder="56912345678" />
                          <button className="btn small primary">Corregir y re-verificar</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
