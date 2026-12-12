import axios from 'axios';

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  errors?: Record<string, string>;
  timestamp?: string;
}

export interface ApiErrorOptions {
  status: number;
  title: string;
  detail: string;
  code?: string;
  type?: string;
  instance?: string;
  errors?: Record<string, string>;
  timestamp?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly code?: string;
  readonly type?: string;
  readonly instance?: string;
  readonly errors?: Record<string, string>;
  readonly timestamp?: string;

  constructor(options: ApiErrorOptions) {
    super(options.detail || options.title);
    this.name = 'ApiError';
    this.status = options.status;
    this.title = options.title;
    this.detail = options.detail;
    this.code = options.code;
    this.type = options.type;
    this.instance = options.instance;
    this.errors = options.errors;
    this.timestamp = options.timestamp;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function asOptionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function asOptionalStringMap(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const result: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === 'string') {
      result[key] = entry;
    }
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

function extractProblemDetail(payload: unknown): ProblemDetail | null {
  if (!isRecord(payload)) {
    return null;
  }

  const problem: ProblemDetail = {
    type: asOptionalString(payload.type),
    title: asOptionalString(payload.title),
    status: asOptionalNumber(payload.status),
    detail: asOptionalString(payload.detail),
    instance: asOptionalString(payload.instance),
    code: asOptionalString(payload.code),
    errors: asOptionalStringMap(payload.errors),
    timestamp: asOptionalString(payload.timestamp),
  };

  if (
    problem.title === undefined &&
    problem.detail === undefined &&
    problem.code === undefined &&
    problem.status === undefined &&
    problem.errors === undefined
  ) {
    return null;
  }

  return problem;
}

function defaultTitleForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Solicitud inválida';
    case 401:
      return 'No autorizado';
    case 403:
      return 'Acceso denegado';
    case 404:
      return 'Recurso no encontrado';
    case 409:
      return 'Conflicto de estado';
    case 422:
      return 'Error de validación';
    case 500:
      return 'Error interno del servidor';
    default:
      return 'Error en la solicitud';
  }
}

function defaultDetailForStatus(status: number): string {
  switch (status) {
    case 401:
      return 'Credenciales inválidas o sesión expirada.';
    case 403:
      return 'No tiene permisos suficientes para realizar esta acción.';
    case 404:
      return 'El recurso solicitado no existe o no está disponible.';
    case 500:
      return 'Ocurrió un error interno en el servidor. Intentá nuevamente.';
    default:
      return 'No se pudo completar la solicitud. Intentá nuevamente.';
  }
}

export function parseProblemDetail(error: unknown): ApiError {
  if (isApiError(error)) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return new ApiError({
        status: 0,
        title: 'Error de conexión',
        detail: 'No se pudo conectar con el servidor. Verificá tu conexión o intentá nuevamente.',
        code: 'NETWORK_ERROR',
      });
    }

    const problem = extractProblemDetail(error.response.data);
    const status = problem?.status ?? error.response.status;

    return new ApiError({
      status,
      title: problem?.title ?? defaultTitleForStatus(status),
      detail: problem?.detail ?? defaultDetailForStatus(status),
      code: problem?.code,
      type: problem?.type,
      instance: problem?.instance,
      errors: problem?.errors,
      timestamp: problem?.timestamp,
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      status: 0,
      title: 'Error inesperado',
      detail: error.message || 'Ocurrió un error inesperado.',
    });
  }

  return new ApiError({
    status: 0,
    title: 'Error inesperado',
    detail: 'Ocurrió un error inesperado.',
  });
}
