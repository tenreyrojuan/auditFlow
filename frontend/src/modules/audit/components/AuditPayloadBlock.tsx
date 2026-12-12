import { Check, Copy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatAuditPayload, hasAuditPayload } from '@/modules/audit/domain/audit.rules';
import { Button } from '@/shared/ui/Button';

export interface AuditPayloadBlockProps {
  eventId: number;
  rawPayload: unknown;
}

export function AuditPayloadBlock({ eventId, rawPayload }: AuditPayloadBlockProps) {
  const [copied, setCopied] = useState(false);

  const formattedPayload = useMemo(() => formatAuditPayload(rawPayload), [rawPayload]);
  const canCopy = hasAuditPayload(rawPayload);

  useEffect(() => {
    setCopied(false);
  }, [eventId]);

  useEffect(() => {
    if (!copied) return;
    const timeoutId = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [copied]);

  const handleCopy = async () => {
    if (!canCopy || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(formattedPayload);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
          Detalle técnico (JSON)
        </h3>
        <Button variant="ghost" size="sm" onClick={() => void handleCopy()} disabled={!canCopy}>
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-status-ok-fg" aria-hidden="true" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copiar</span>
            </>
          )}
        </Button>
      </div>
      <pre className="max-h-72 overflow-auto rounded-md border border-hairline bg-surface-subtle p-3 font-mono text-xs tabular-nums break-words whitespace-pre-wrap text-ink">
        {formattedPayload}
      </pre>
    </section>
  );
}
