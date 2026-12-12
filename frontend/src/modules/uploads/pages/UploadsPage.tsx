import { FileUp } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { UploadsHistoryTable } from '@/modules/uploads/components/UploadsHistoryTable';
import { DEFAULT_TENANT_ID, DEFAULT_UPLOADS_PAGE_SIZE } from '@/modules/uploads/domain/uploads.rules';
import { useIngestionBatches } from '@/modules/uploads/hooks/useIngestionBatches';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { TablePagination } from '@/shared/ui/TablePagination';

export function UploadsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const tenantId = user?.tenantId || DEFAULT_TENANT_ID;
  const [page, setPage] = useState(0);

  const history = useIngestionBatches({ tenantId, page, size: DEFAULT_UPLOADS_PAGE_SIZE });
  const pageData = history.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Importación de comprobantes y extractos"
        subtitle="Subí archivos CSV contables y verificá el resultado de procesamiento de cada lote."
        actions={
          <Button variant="primary" size="md" onClick={() => navigate('/uploads/new')}>
            <FileUp className="h-4 w-4" aria-hidden="true" />
            <span>Importar CSV</span>
          </Button>
        }
      />

      <UploadsHistoryTable
        batches={history.batches}
        page={page}
        pageSize={DEFAULT_UPLOADS_PAGE_SIZE}
        totalPages={pageData?.totalPages ?? 0}
        isLoading={history.isLoading}
        isFetching={history.isFetching}
        isError={history.isError}
        errorMessage={history.errorMessage}
        onRetry={() => void history.refetch()}
        footer={
          <TablePagination
            page={pageData?.page ?? page}
            pageSize={pageData?.size ?? DEFAULT_UPLOADS_PAGE_SIZE}
            totalPages={pageData?.totalPages ?? 0}
            totalElements={pageData?.totalElements ?? 0}
            isFirst={pageData?.first ?? true}
            isLast={pageData?.last ?? true}
            isFetching={history.isFetching}
            itemLabel="lotes"
            onPageChange={setPage}
          />
        }
      />
    </div>
  );
}
