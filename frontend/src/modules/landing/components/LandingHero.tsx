import { BarChart3, Lock, type LucideIcon, ShieldCheck } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { PowerBiPreviewWindow } from '@/modules/landing/components/PowerBiPreviewWindow';
import { HERO_TRUST_ITEMS, type HeroTrustItem } from '@/modules/landing/domain/analyticsPreview';

export interface LandingHeroProps {
  isAuthenticated: boolean;
  userEmail: string | null;
}

const TRUST_ICONS: Readonly<Record<HeroTrustItem['id'], LucideIcon>> = {
  powerbi: BarChart3,
  audit: Lock,
  roles: ShieldCheck,
};

export function LandingHero({ isAuthenticated, userEmail }: LandingHeroProps) {
  const ctaPath = isAuthenticated ? '/reconciliation' : '/login';
  const ctaLabel = isAuthenticated ? 'Ir al panel' : 'Acceder a la plataforma';

  const handleScrollToHowItWorks = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('como-funciona');
    if (!target) {
      return;
    }
    event.preventDefault();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <section
      aria-labelledby="landing-hero-heading"
      className="relative overflow-hidden border-b border-hairline"
    >
      <div
        aria-hidden="true"
        className="bg-hero-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_70%_40%,black_35%,transparent_85%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-5">
            <p className="inline-block rounded-md border border-hairline-strong bg-surface px-2.5 py-1 text-xs font-medium text-brand">
              Auditoría y Conciliación Financiera
            </p>

            <h1
              id="landing-hero-heading"
              className="mt-5 text-3xl font-bold leading-[1.12] tracking-tight text-balance text-ink sm:text-4xl lg:text-[2.5rem]"
            >
              Precisión contable y trazabilidad inmutable en cada cierre.
            </h1>

            <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-ink-muted">
              Consolidá extractos bancarios y comprobantes, detectá desvíos por severidad y mantené
              un registro de auditoría listo para reportes en Power BI.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to={ctaPath}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-brand bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:border-brand-hover hover:bg-brand-hover active:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                {ctaLabel}
              </Link>

              <a
                href="#como-funciona"
                onClick={handleScrollToHowItWorks}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-hairline-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors duration-150 hover:border-ink-subtle hover:bg-surface-subtle active:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                Ver cómo funciona
              </a>
            </div>

            {isAuthenticated && userEmail && (
              <p className="mt-3 text-xs text-ink-muted">
                Sesión activa: <span className="font-medium text-ink">{userEmail}</span>
              </p>
            )}

            <ul
              aria-label="Garantías clave de la plataforma"
              className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-hairline pt-5 text-xs font-medium text-ink-muted"
            >
              {HERO_TRUST_ITEMS.map((item) => {
                const Icon = TRUST_ICONS[item.id];
                return (
                  <li key={item.id} className="inline-flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                    <span>{item.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <PowerBiPreviewWindow />
          </div>
        </div>
      </div>
    </section>
  );
}
