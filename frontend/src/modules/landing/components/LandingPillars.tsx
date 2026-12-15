import { FileSpreadsheet, type LucideIcon, Scale, ShieldCheck } from 'lucide-react';
import { LANDING_PILLARS, type LandingPillar } from '@/modules/landing/domain/analyticsPreview';

const PILLAR_ICONS: Readonly<Record<LandingPillar['id'], LucideIcon>> = {
  duplicates: FileSpreadsheet,
  accuracy: Scale,
  traceability: ShieldCheck,
};

export function LandingPillars() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="landing-pillars-heading"
      className="scroll-mt-16 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h2
            id="landing-pillars-heading"
            className="text-xl font-semibold tracking-tight text-ink sm:text-2xl"
          >
            Control contable de extremo a extremo en cada cierre
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
            Estructura operativa diseñada para equipos de administración, finanzas y auditoría
            interna.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-surface md:grid-cols-3 md:divide-x md:divide-y-0">
          {LANDING_PILLARS.map((pillar) => {
            const Icon = PILLAR_ICONS[pillar.id];
            return (
              <article key={pillar.id} className="p-6 sm:p-7">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-surface-subtle text-brand">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold tracking-tight text-ink">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{pillar.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
