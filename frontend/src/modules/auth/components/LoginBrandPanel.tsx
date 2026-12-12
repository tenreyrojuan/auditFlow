import { ShieldCheck } from 'lucide-react';

interface LedgerPillar {
  title: string;
  description: string;
}

const LEDGER_PILLARS: readonly LedgerPillar[] = [
  {
    title: 'CONTROL DE DUPLICADOS',
    description: 'Importación controlada de comprobantes y extractos sin reprocesos ni duplicados.',
  },
  {
    title: 'EXACTITUD CONTABLE',
    description: 'Conciliación exacta de importes y clasificación de desvíos por severidad.',
  },
  {
    title: 'TRAZABILIDAD INMUTABLE',
    description: 'Registro de auditoría inmutable con respaldo completo para reportes en Power BI.',
  },
];

export function LoginBrandPanel() {
  return (
    <aside className="bg-brand-gradient relative hidden overflow-hidden text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div className="bg-ledger-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-y-0 left-12 w-px bg-white/12"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-white/25 bg-white/10">
          <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
        </div>
        <div>
          <p className="text-base font-semibold tracking-tight text-white">AuditFlow</p>
          <p className="text-xs text-white/70">Auditoría y Conciliación Financiera</p>
        </div>
      </div>

      <div className="relative z-10 max-w-lg space-y-8">
        <div className="space-y-4">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance text-white">
            Precisión contable y trazabilidad inmutable en cada cierre.
          </h1>
          <p className="text-sm leading-relaxed text-white/85">
            Consolidá extractos, resolvé desvíos bajo control de roles y mantené cada transición de
            estado documentada de extremo a extremo.
          </p>
        </div>

        <dl className="divide-y divide-white/15 border-y border-white/15">
          {LEDGER_PILLARS.map((pillar) => (
            <div key={pillar.title} className="grid grid-cols-[11rem_1fr] items-baseline gap-4 py-3">
              <dt className="text-[11px] font-semibold tracking-wide text-white/95">
                {pillar.title}
              </dt>
              <dd className="text-xs leading-relaxed text-white/80">{pillar.description}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="relative z-10 border-t border-white/15 pt-5 text-xs text-white/75">
        <span>Entorno corporativo de control contable</span>
      </div>
    </aside>
  );
}
