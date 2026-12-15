import { Loader2 } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

export interface DemoAccessSectionProps {
  disabled: boolean;
  isLoading: boolean;
  onDemoLogin: () => void;
}

export function DemoAccessSection({
  disabled,
  isLoading,
  onDemoLogin,
}: DemoAccessSectionProps) {
  return (
    <div className="mt-5 space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
        <span className="text-xs text-ink-subtle">o explorá la plataforma</span>
        <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
      </div>

      <Button
        type="button"
        variant="secondary"
        disabled={disabled}
        onClick={onDemoLogin}
        aria-busy={isLoading}
        className="w-full py-2.5"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Ingresando con cuenta de prueba...
          </>
        ) : (
          'Ingresar con cuenta de prueba'
        )}
      </Button>

      <p className="text-center text-xs text-ink-muted">
        Acceso de demostración con permisos limitados
      </p>
    </div>
  );
}
