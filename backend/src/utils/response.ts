/** Every JSON response uses this shape. */
export interface AppResponseWrapperDTO<T> {
  status: 'success' | 'error';
  message: string;
  data: T;
}

export interface ErrorDetail {
  field?: string;
  message: string;
}

export function createSuccessResponse<T>(
  message: string,
  data: T,
): AppResponseWrapperDTO<T> {
  return { status: 'success', message, data };
}

export function createErrorResponse(
  message: string,
  errors: ErrorDetail[] = [],
): AppResponseWrapperDTO<ErrorDetail[]> {
  return { status: 'error', message, data: errors };
}
