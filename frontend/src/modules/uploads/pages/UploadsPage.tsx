import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { CsvUploadCard } from '@/modules/uploads/components/CsvUploadCard';
import { UploadsHistoryTable } from '@/modules/uploads/components/UploadsHistoryTable';
import { DEFAULT_TENANT_ID, DEFAULT_UPLOADS_PAGE_SIZE } from '@/modules/uploads/domain/uploads.rules';
import { useIngestionBatches } from '@/modules/uploads/hooks/useIngestionBatches';
import { useUploadCsv } from '@/modules/uploads/hooks/useUploadCsv';
import { TablePagination } from '@/shared/ui/TablePagination';

export function UploadsPage() {
  const { user } = useAuth();
  const tenantId = user?.tenantId || DEFAULT_TENANT_ID;
  const [page, setPage] = useState(0);

  const history = useIngestionBatches({ tenantId, page, size: DEFAULT_UPLOADS_PAGE_SIZE });
  const upload = useUploadCsv({ tenantId, onUploaded: () => setPage(0) });
  const pageData = history.data;

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-lg font-semibold tracking-tight text-ink">
          Importación de comprobantes y extractos
        </h1>
        <p className="text-sm text-ink-muted">
          Subí archivos CSV contables y verificá el resultado de cada lote importado.
        </p>
      </header>

      <CsvUploadCard
        sourceType={upload.sourceType}
        selectedFile={upload.selectedFile}
        validationError={upload.validationError}
        isUploading={upload.isUploading}
        uploadedBatch={upload.uploadedBatch}
        uploadError={upload.uploadError}
        onSourceTypeChange={upload.setSourceType}
        onFileSelect={upload.selectFile}
        onSubmit={upload.submitUpload}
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
            page={pageData?.page ?? page} pageSize={pageData?.size ?? DEFAULT_UPLOADS_PAGE_SIZE}
            totalPages={pageData?.totalPages ?? 0} totalElements={pageData?.totalElements ?? 0}
            isFirst={pageData?.first ?? true} isLast={pageData?.last ?? true}
            isFetching={history.isFetching} itemLabel="lotes" onPageChange={setPage}
          />
        }
      />
    </div>
  );
}
