import Link from 'next/link';
import { accountCommand } from '@/app/actions';
import AutoRefresh from '@/components/AutoRefresh';
import CopyButton from '@/components/CopyButton';
import Flash from '@/components/Flash';
import { AccountBadge, Badge, Card, Meter, PageHeader, Stat } from '@/components/ui';
import { ago, contactLabel, fmtDateTime, pct } from '@/lib/format';
import { ensureManualDrafts } from '@/lib/maintenance';
import { getManualQueue, getOverview } from '@/lib/queries';
import { PIPELINE, CLOSED, STAGE_LABEL, HOT } from '@/lib/stages';

function Sec({ title, tag }: { title: string; tag?: string }) {
  return <div className="sec"><h2>{title}</h2>{tag ? <span className="tag">{tag}</span> : null}<span className="line" /></div>;
}
const arrow = <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" /></svg>;

export default async function Overview({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const o = await getOverview();
  const manualAccounts = o.accounts.filter((a) => a.first_message_mode === 'manual' && a.status === 'activa' && !a.simulated);
  const manualQueues = await Promise.all(manualAccounts.map(async (account) => {
    await ensureManualDrafts(account.id, 20);
    return { account, drafts: await getManualQueue(account.id) };
  }));
  const funnel = Object.fromEntries(o.funnel.map((f) => [f.stage, f.n]));
  const total = o.funnel.reduce((a, f) => a + f.n, 0);
  const maxBar = Math.max(1, ...o.funnel.map((f) => f.n));
  const contacted = o.rate?.sent ?? 0;

  const hotCount = HOT.reduce((a, st) => a + (funnel[st] ?? 0), 0);
  const manualPending = manualQueues.reduce((a, { drafts }) => a + drafts.length, 0);
  const errorsCount = (o.day?.needs_action ?? 0) + (o.day?.in_review ?? 0);

  return (
    <>
      <AutoRefresh seconds={15} />
      <PageHeader title="Resumen" sub={`${total.toLocaleString('es-CL')} contactos · se actualiza solo`} />
      <Flash msg={msg} />

      {/* ───── Para hacer ahora ───── */}
      <Sec title="Para hacer ahora" tag="lo que requiere tu acción" />
      <div className="todo">
        <Link className="act hot" href="/pipeline">
          <span className="go">{arrow}</span>
          <span className="ico"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3s5 3.5 5 8a5 5 0 01-10 0c0-1.5.7-2.8.7-2.8S8 11 9 11c0-3 3-8 3-8z" /></svg></span>
          <span className="big">{hotCount}</span>
          <span className="lbl">Leads calientes</span>
          <span className="as">interesados, con reunión o por derivar</span>
        </Link>
        <Link className="act manual" href="/manual">
          <span className="go">{arrow}</span>
          <span className="ico"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M4 4l16 8-16 8 3-8-3-8z" /></svg></span>
          <span className="big">{manualPending}</span>
          <span className="lbl">Primeros mensajes</span>
          <span className="as">cola manual lista para enviar</span>
        </Link>
        <Link className="act err" href="/errors">
          <span className="go">{arrow}</span>
          <span className="ico"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6A2 2 0 0022 18L13.7 3.9a2 2 0 00-3.4 0z" /></svg></span>
          <span className="big">{errorsCount}</span>
          <span className="lbl">Errores y revisión</span>
          <span className="as">no salieron o requieren decisión</span>
        </Link>
        <Link className="act fix" href="/telefonos">
          <span className="go">{arrow}</span>
          <span className="ico"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.5 14.5l2.3 2.3a1 1 0 010 1.4l-1 1a2 2 0 01-2.3.4 16 16 0 01-7.3-7.3 2 2 0 01.4-2.3l1-1a1 1 0 011.4 0L14.5 13M14 6l6 6M20 6l-6 6" /></svg></span>
          <span className="big">{o.phonesToFix ?? 0}</span>
          <span className="lbl">Teléfonos por corregir</span>
          <span className="as">WhatsApp no los acepta — corrígelos</span>
        </Link>
      </div>

      {/* ───── Métricas ───── */}
      <Sec title="Hoy" tag="últimas 24 horas" />
      <div className="grid cols-4">
        <Stat label="Enviados (24 h)" value={o.day?.sent_24h ?? 0} sub={`${pct(o.day?.delivered_24h ?? 0, o.day?.sent_24h ?? 0)} entregados`} />
        <Stat label="Respuestas (24 h)" value={o.day?.replies_24h ?? 0} tone="ok" />
        <Stat label="Tasa de respuesta (1er mensaje)" value={pct(o.rate?.replied ?? 0, contacted)} sub={`${o.rate?.replied ?? 0} de ${contacted} · ${o.rate?.qualified ?? 0} calificados/clientes`} />
        <Stat label="Requieren tu atención" value={errorsCount} tone={errorsCount ? 'bad' : undefined} sub={<Link href="/errors">ver errores</Link>} />
      </div>

      {manualAccounts.length > 0 ? (
        <>
          <Sec title="Primeros mensajes pendientes" tag="los envías tú" />
          <Card>
            <p className="muted small">Copia el texto y envíalo desde el WhatsApp del número indicado. Al detectar el envío, los seguimientos continúan automáticamente. Para cambiar el texto, saltar un contacto o marcarlo como enviado, abre la cola manual.</p>
            {manualQueues.every(({ drafts }) => drafts.length === 0) ? (
              <p className="empty">No hay mensajes listos ahora. <Link href="/manual">Ver cola manual</Link>.</p>
            ) : (
              <div className="grid cols-2">
                {manualQueues.flatMap(({ account, drafts }) => drafts.map((draft: any) => (
                  <Card key={draft.message_id} title={contactLabel(draft)}>
                    <div className="muted small">{account.label} · {account.phone ?? 'sin número vinculado'} · {draft.phone}</div>
                    {draft.address || draft.instagram || draft.website ? <div className="muted small">{[draft.address, draft.instagram, draft.website].filter(Boolean).join(' · ')}</div> : null}
                    <div className="draft">{draft.body}</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <a className="btn small primary" target="_blank" rel="noreferrer" href={`https://wa.me/${draft.phone.replace('+', '')}?text=${encodeURIComponent(draft.body)}`}>Abrir WhatsApp</a>
                      <CopyButton text={draft.body} />
                      <Link className="btn small" href={`/manual?account=${account.id}`}>Gestionar cola</Link>
                    </div>
                  </Card>
                )))}
              </div>
            )}
          </Card>
        </>
      ) : null}

      {/* ───── Números ───── */}
      <Sec title="Números de WhatsApp" tag={o.accounts.length > 1 ? 'reparto de contactos nuevos' : undefined} />
      {o.accounts.length === 0 ? (
        <Card><p className="empty">Aún no hay números. <Link href="/accounts">Agrega el primero</Link> y vincúlalo con el QR.</p></Card>
      ) : (
        <div className="grid cols-2">
          {o.accounts.map((a) => {
            const rb = o.rateByAccount.find((r) => r.account_id === a.id);
            const warn = a.cap_info as any;
            return (
              <Card key={a.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
                  <div>
                    <h3 style={{ marginBottom: 2 }}>{a.label} {a.simulated ? <Badge tone="info">simulado</Badge> : null}</h3>
                    <div className="muted small">{a.phone ?? 'sin vincular'} · primer mensaje: {a.first_message_mode === 'auto' ? 'automático' : 'manual'}</div>
                  </div>
                  <AccountBadge status={a.status} />
                </div>
                {a.status_reason && a.status !== 'activa' ? <p className="alert warn small">Motivo: <b>{a.status_reason}</b>{a.paused_until ? ` · hasta ${fmtDateTime(a.paused_until, o.settings.timezone)}` : ''}</p> : null}
                {warn?.new_chat_cap?.status && warn.new_chat_cap.status !== 'NONE' ? <p className="alert warn small">WhatsApp: límite de chats nuevos {warn.new_chat_cap.status} ({warn.new_chat_cap.used ?? '?'}/{warn.new_chat_cap.total ?? '?'})</p> : null}
                {!a.proxy_url && !a.simulated ? <p className="muted small">Sin proxy: sale por la IP del servidor.</p> : null}
                <div style={{ display: 'grid', gap: 10, margin: '12px 0' }}>
                  <div><div className="small" style={{ display: 'flex', justifyContent: 'space-between' }}><span>Enviados hoy</span><b>{a.today} / {a.daily_total_cap}</b></div><Meter value={a.today} max={a.daily_total_cap} /></div>
                  <div><div className="small" style={{ display: 'flex', justifyContent: 'space-between' }}><span>Contactos nuevos hoy</span><b>{a.new_today} / {a.new_cap}</b></div><Meter value={a.new_today} max={a.new_cap} /></div>
                  <div><div className="small" style={{ display: 'flex', justifyContent: 'space-between' }}><span>Última hora</span><b>{a.last_hour} / {a.hourly_cap}</b></div><Meter value={a.last_hour} max={a.hourly_cap} /></div>
                </div>
                <div className="muted small">
                  Último envío {ago(a.last_sent_at)} · latido {ago(a.last_heartbeat)} · respuesta {pct(rb?.replied ?? 0, rb?.sent ?? 0)} ({rb?.replied ?? 0}/{rb?.sent ?? 0})
                  {a.consecutive_failures > 0 ? <> · <b style={{ color: 'var(--bad)' }}>{a.consecutive_failures} fallos seguidos</b></> : null}
                </div>
                <form action={accountCommand} style={{ marginTop: 10 }}>
                  <input type="hidden" name="account_id" value={a.id} />
                  <button className="btn small" name="type" value={a.status === 'pausada_manual' ? 'resume' : a.status === 'pausada_auto' ? 'resume' : 'pause'}>
                    {a.status === 'pausada_manual' || a.status === 'pausada_auto' ? 'Reanudar' : 'Pausar este número'}
                  </button>{' '}
                  <Link className="btn small" href="/accounts">Administrar</Link>
                </form>
              </Card>
            );
          })}
        </div>
      )}

      {/* ───── Embudo / cola / worker ───── */}
      <Sec title="Embudo y cola" />
      <div className="grid cols-2">
        <Card title="Embudo">
          <div className="bars">
            {[...PIPELINE, ...CLOSED].map((st) => (
              <div className="row" key={st}>
                <Link href={`/contacts?stage=${st}`} className="small">{STAGE_LABEL[st]}</Link>
                <Meter value={funnel[st] ?? 0} max={maxBar} tone={st === 'cliente' || st === 'reunion' ? 'ok' : st === 'opt_out' || st === 'perdido' ? 'bad' : undefined} />
                <span className="small" style={{ textAlign: 'right' }}>{funnel[st] ?? 0}</span>
              </div>
            ))}
          </div>
        </Card>
        <div>
          <Card title="Cola">
            <div className="grid cols-2" style={{ gap: 10 }}>
              <Stat label="Seguimientos por enviar ahora" value={o.queue?.followups_due ?? 0} />
              <Stat label="Seguimientos en las próximas 24 h" value={o.queue?.followups_24h ?? 0} />
              <Stat label="Válidos listos para el 1er mensaje" value={o.queue?.ready_new ?? 0} tone={(o.queue?.ready_new ?? 0) === 0 ? 'warn' : undefined} />
              <Stat label="Pendientes de verificar" value={o.queue?.unverified ?? 0} />
            </div>
          </Card>
          <Card title="Servicio worker">
            {o.workers.length === 0 ? <p className="alert bad">Nunca se ha conectado ningún worker.</p> : (
              <table><tbody>
                {o.workers.map((w) => (
                  <tr key={w.worker_id}><td className="mono">{w.worker_id}</td><td>{w.age < 60 ? <Badge tone="ok">activo</Badge> : <Badge tone="bad">sin señal</Badge>}</td><td className="muted small">hace {w.age < 90 ? `${w.age}s` : `${Math.round(w.age / 60)} min`}</td></tr>
                ))}
              </tbody></table>
            )}
          </Card>
        </div>
      </div>

      {/* ───── Alertas ───── */}
      <Sec title="Alertas recientes" />
      <Card>
        {o.events.length === 0 ? <p className="empty">Sin alertas. Todo tranquilo.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Cuándo</th><th>Nivel</th><th>Evento</th><th>Detalle</th></tr></thead>
            <tbody>
              {o.events.map((e: any) => (
                <tr key={e.id}>
                  <td className="small">{fmtDateTime(e.ts, o.settings.timezone)}</td>
                  <td><Badge tone={e.level === 'warn' ? 'warn' : 'bad'}>{e.level}</Badge></td>
                  <td>{e.type}{e.account_id ? <span className="muted small"> · cuenta #{e.account_id}</span> : null}</td>
                  <td className="small muted">{Object.entries(e.detail ?? {}).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join(' · ').slice(0, 160)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
        <p className="small"><Link href="/errors">Ver todos los eventos y errores</Link></p>
      </Card>
    </>
  );
}
