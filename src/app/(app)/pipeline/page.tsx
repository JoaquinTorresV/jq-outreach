import Link from 'next/link';
import { pipelineMove } from '@/app/actions';
import AutoRefresh from '@/components/AutoRefresh';
import { PageHeader } from '@/components/ui';
import { ago, contactLabel } from '@/lib/format';
import { getAccounts, getPipeline } from '@/lib/queries';
import { PHASES, STAGE_LABEL } from '@/lib/stages';

const PHASE_COLOR: Record<string, string> = { mute: '#64748b', info: 'var(--brand)', hot: 'var(--hot)', ok: 'var(--ok)' };
const STAGE_DOT: Record<string, string> = {
  nuevo: '#64748b', valido: '#94a3b8', contactado: 'var(--brand)', seguimiento_1: '#6d8bff', seguimiento_2: '#8098ff', seguimiento_3: '#95a7ff',
  respondio: 'var(--info)', interesado: 'var(--hot)', reunion: 'var(--ok)', derivar: 'var(--warn)',
  cliente: 'var(--ok)', perdido: 'var(--bad)', opt_out: '#9ca3af', agotado: '#6b7280',
  sin_whatsapp: '#6b7280', invalido: '#6b7280', revision: 'var(--warn)', descartado: '#6b7280',
};
const STAGE_DESC: Record<string, string> = {
  respondio: 'contestó — por clasificar', interesado: 'quiere avanzar — la IA sigue', reunion: 'agendó — prepárate', derivar: 'pidió humano, factura, pago u otro canal',
  cliente: 'cerraste 🎉', perdido: 'no le interesó — reactiva a futuro', opt_out: 'pidió no recibir más · no se reactivan', agotado: '3 seguimientos sin respuesta',
  nuevo: 'esperando verificar WhatsApp', valido: 'listos para el 1er mensaje', revision: 'corrige el teléfono y vuelve a entrar',
  sin_whatsapp: 'no tiene WhatsApp', invalido: 'número inválido', descartado: 'descartado a mano',
};
type Act = { op: string; label: string; cls?: string };
const STAGE_ACTIONS: Record<string, Act[]> = {
  respondio: [{ op: 'interesado', label: 'Interesado', cls: 'hot' }, { op: 'perdido', label: 'Perdido', cls: 'bad' }],
  interesado: [{ op: 'reunion', label: 'Reunión', cls: 'good' }, { op: 'derivar', label: 'Derivar' }],
  reunion: [{ op: 'cliente', label: 'Cliente', cls: 'good' }, { op: 'perdido', label: 'No cerró', cls: 'bad' }],
  derivar: [{ op: 'cliente', label: 'Cliente', cls: 'good' }, { op: 'perdido', label: 'Descartar', cls: 'bad' }],
  perdido: [{ op: 'reactivate', label: 'Reactivar', cls: 'hot' }],
  agotado: [{ op: 'reactivate', label: 'Reactivar', cls: 'hot' }],
};
const SHOW_CARDS = new Set(['valido', 'contactado', 'seguimiento_1', 'seguimiento_2', 'seguimiento_3', 'respondio', 'interesado', 'reunion', 'derivar', 'cliente', 'perdido', 'agotado']);

export default async function Pipeline() {
  const [{ counts, cards }, accounts] = await Promise.all([getPipeline(12), getAccounts()]);
  const n = Object.fromEntries(counts.map((c) => [c.stage, c.n]));
  const label = (id: number | null) => accounts.find((a) => a.id === id)?.label;

  return (
    <>
      <AutoRefresh seconds={20} />
      <PageHeader title="Pipeline" sub="Cada fase responde una pregunta distinta. Usa las acciones de cada tarjeta para mover sin abrir la ficha." />

      {PHASES.map((phase) => (
        <div key={phase.key} className={`phase${phase.key === 'conversacion' ? ' attention' : ''}`}>
          <div className="phase-h">
            <span className="pbar" style={{ background: PHASE_COLOR[phase.tone] ?? 'var(--brand)' }} />
            <span className="pt">{phase.label}</span>
            <span className="pd">{phase.hint}</span>
            <span className="pline" />
          </div>
          <div className="cols">
            {phase.stages.map((stage) => {
              const count = n[stage] ?? 0;
              const show = SHOW_CARDS.has(stage);
              const stageCards = show ? cards.filter((c) => c.stage === stage) : [];
              const acts = STAGE_ACTIONS[stage];
              return (
                <div className={`col${show ? '' : ' slim'}`} key={stage}>
                  <div className="col-h">
                    <span className="cdot" style={{ background: STAGE_DOT[stage] ?? 'var(--muted)' }} />
                    <span className="cn">{STAGE_LABEL[stage]}</span>
                    <Link href={`/contacts?stage=${stage}`} className="cc">{count}</Link>
                  </div>
                  {STAGE_DESC[stage] ? <div className="desc">{STAGE_DESC[stage]}</div> : null}
                  {stageCards.map((c) => (
                    <div className="kcard" key={c.id}>
                      <Link href={`/contacts/${c.id}`} className="t">{contactLabel(c)}</Link>
                      <div className="m">{c.business_name ?? c.phone}{label(c.account_id) ? ` · ${label(c.account_id)}` : ''}</div>
                      <div className="m">{c.last_inbound_at ? `respondió ${ago(c.last_inbound_at)}` : c.next_action_at ? `próximo ${ago(c.next_action_at)}` : `act. ${ago(c.updated_at)}`}</div>
                      {acts ? (
                        <div className="acts">
                          {acts.map((a) => (
                            <form action={pipelineMove} key={a.op}>
                              <input type="hidden" name="contact_id" value={c.id} />
                              <button className={`chip ${a.cls ?? ''}`} name="op" value={a.op}>{a.label}</button>
                            </form>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                  {show && count > stageCards.length ? <Link className="more" href={`/contacts?stage=${stage}`}>ver los {count} →</Link> : null}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
