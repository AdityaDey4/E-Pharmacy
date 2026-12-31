import { isAxiosError } from 'axios'
import type { ApiErrorDetail, ApiResponse } from '@/lib/api'

export interface FormErrors {
  message: string
  fields: Record<string, string>
}

/** Turns any request failure into text that is safe to show. */
export function readError(error: unknown): FormErrors {
  if (isAxiosError<ApiResponse<ApiErrorDetail[]>>(error)) {
    if (!error.response) {
      return { message: 'Cannot reach the server. Check your connection and try again.', fields: {} }
    }
    const { status, data } = error.response
    const fields: Record<string, string> = {}
    for (const detail of Array.isArray(data?.data) ? data.data : []) {
      // The first message for a field is enough.
      if (detail.field) fields[detail.field] ??= detail.message
    }
    if (status < 500 && data?.message) return { message: data.message, fields }
  }
  return { message: 'Something went wrong. Please try again.', fields: {} }
}
