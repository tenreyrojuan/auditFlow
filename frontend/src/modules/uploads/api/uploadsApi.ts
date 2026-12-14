import type {
  FetchIngestionBatchesParams,
  IngestionBatch,
  UploadCsvInput,
} from '@/modules/uploads/domain/uploads.types';
import { httpClient } from '@/shared/api/httpClient';
import type { PageResponse } from '@/shared/types/pagination';

const INGESTIONS_BASE_PATH = '/api/v1/ingestions';

export async function fetchIngestionBatches({
  tenantId,
  page,
  size,
}: FetchIngestionBatchesParams): Promise<PageResponse<IngestionBatch>> {
  const { data } = await httpClient.get<PageResponse<IngestionBatch>>(INGESTIONS_BASE_PATH, {
    params: {
      tenantId,
      page,
      size,
    },
  });
  return data;
}

export async function uploadCsvBatch({
  file,
  sourceType,
  tenantId,
}: UploadCsvInput): Promise<IngestionBatch> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('sourceType', sourceType);
  formData.append('tenantId', tenantId);

  const { data } = await httpClient.post<IngestionBatch>(
    `${INGESTIONS_BASE_PATH}/upload`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 120_000,
    },
  );
  return data;
}
