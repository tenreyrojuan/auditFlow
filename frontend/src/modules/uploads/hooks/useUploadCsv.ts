import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { uploadCsvBatch } from '@/modules/uploads/api/uploadsApi';
import { validateCsvFile } from '@/modules/uploads/domain/uploads.rules';
import type {
  IngestionBatch,
  SourceType,
  UploadCsvInput,
  UploadErrorInfo,
} from '@/modules/uploads/domain/uploads.types';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export interface UseUploadCsvOptions {
  tenantId: string;
  onUploaded?: (batch: IngestionBatch) => void;
}

function classifyUploadError(error: unknown): UploadErrorInfo {
  const apiError = parseProblemDetail(error);

  if (apiError.status === 409) {
    return {
      kind: 'duplicate',
      status: 409,
      title: 'Archivo duplicado rechazado',
      detail:
        apiError.detail ||
        'Este archivo ya fue importado previamente para este espacio de trabajo y no se volvió a procesar.',
    };
  }

  if (apiError.status === 400 || apiError.status === 422) {
    return {
      kind: 'validation',
      status: apiError.status,
      title: 'Error de validación en el archivo',
      detail: apiError.detail,
      fieldErrors: apiError.errors,
    };
  }

  if (apiError.status === 0 || apiError.code === 'NETWORK_ERROR') {
    return {
      kind: 'network',
      status: 0,
      title: 'Error de conexión',
      detail: apiError.detail,
    };
  }

  return {
    kind: 'unexpected',
    status: apiError.status,
    title: apiError.title,
    detail: apiError.detail,
  };
}

/**
 * Pessimistic CSV upload mutation: disables controls while pending,
 * never applies optimistic cache updates, and invalidates ['ingestions'] only on HTTP 200/201.
 */
export function useUploadCsv({ tenantId, onUploaded }: UseUploadCsvOptions) {
  const queryClient = useQueryClient();
  const [sourceType, setSourceTypeState] = useState<SourceType>('AFIP_PURCHASES');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const mutation = useMutation<IngestionBatch, ApiError, UploadCsvInput>({
    mutationFn: uploadCsvBatch,
    onSuccess: async (batch) => {
      setSelectedFile(null);
      setValidationError(null);
      await queryClient.invalidateQueries({ queryKey: ['ingestions'] });
      onUploaded?.(batch);
    },
  });

  const { mutate, reset, isError, isPending, data, error } = mutation;

  const selectFile = useCallback(
    (file: File | null) => {
      reset();
      if (!file) {
        setSelectedFile(null);
        setValidationError(null);
        return;
      }

      const result = validateCsvFile(file);
      if (!result.valid) {
        setSelectedFile(null);
        setValidationError(result.error);
        return;
      }

      setSelectedFile(file);
      setValidationError(null);
    },
    [reset],
  );

  const setSourceType = useCallback(
    (nextSource: SourceType) => {
      setSourceTypeState(nextSource);
      if (isError) {
        reset();
      }
    },
    [isError, reset],
  );

  const submitUpload = useCallback(() => {
    const result = validateCsvFile(selectedFile);
    if (!result.valid || !selectedFile) {
      setValidationError(result.error);
      return;
    }

    setValidationError(null);
    mutate({ file: selectedFile, sourceType, tenantId });
  }, [mutate, selectedFile, sourceType, tenantId]);

  const uploadError = useMemo(() => (error ? classifyUploadError(error) : null), [error]);

  return {
    sourceType,
    selectedFile,
    validationError,
    isUploading: isPending,
    uploadedBatch: data ?? null,
    uploadError,
    setSourceType,
    selectFile,
    submitUpload,
    resetFeedback: reset,
  };
}
