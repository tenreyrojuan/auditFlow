import { ShieldCheck } from 'lucide-react';

interface LedgerPillar {
  code: string;
  description: string;
}

const LEDGER_PILLARS: readonly LedgerPillar[] = [
  {
    code: 'SHA-256',
    description: 'Ingesta idempotente de lotes bancarios y extractos CSV sin duplicados.',
  },
  {
    code: 'DECIMAL(19,4)',
    description: 'Conciliación aritmética exacta y control de anomalías por severidad.',
  },
  {
    code: 'APPEND-ONLY',
    description: 'Registro de auditoría inmutable con trazabilidad completa hacia Power BI.',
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

      <div className="relative z-10 max-w-md space-y-8">
        <div className="space-y-4">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance text-white">
            Precisión contable y trazabilidad inmutable en cada cierre.
          </h1>
          <p className="text-sm leading-relaxed text-white/80">
            Consolidá extractos, resolvé desvíos bajo control de roles y mantené cada transición de
            estado documentada de extremo a extremo.
          </p>
        </div>

        <dl className="divide-y divide-white/15 border-y border-white/15">
          {LEDGER_PILLARS.map((pillar) => (
            <div key={pillar.code} className="grid grid-cols-[8.5rem_1fr] items-baseline gap-4 py-3">
              <dt className="font-mono text-xs font-medium tabular-nums text-white/90">
                {pillar.code}
              </dt>
              <dd className="text-xs leading-relaxed text-white/75">{pillar.description}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-white/65">
        <span>Entorno corporativo de control contable</span>
        <span className="font-mono tabular-nums">UTC / ART</span>
      </div>
    </aside>
  );
}
