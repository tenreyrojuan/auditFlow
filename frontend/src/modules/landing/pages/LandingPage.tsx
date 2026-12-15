import { useAuth } from '@/app/providers/AuthContext';
import { LandingFooter } from '@/modules/landing/components/LandingFooter';
import { LandingHero } from '@/modules/landing/components/LandingHero';
import { LandingNavbar } from '@/modules/landing/components/LandingNavbar';
import { LandingPillars } from '@/modules/landing/components/LandingPillars';

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="font-landing flex min-h-screen flex-col bg-canvas text-ink">
      <LandingNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1">
        <LandingHero isAuthenticated={isAuthenticated} userEmail={user?.email ?? null} />
        <LandingPillars />
      </main>

      <LandingFooter />
    </div>
  );
}
