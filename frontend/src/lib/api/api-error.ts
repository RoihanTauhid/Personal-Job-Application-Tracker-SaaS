import axios from "axios";
import type { ApiErrorResponse } from "@/types/api";

export class ApiError extends Error {
  status: number;
  code?: string;
  fields?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fields?: Record<string, string>,
    code?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
    this.code = code;
  }
}

export function parseApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as Partial<ApiErrorResponse> | undefined;

    if (status === 0) {
      return new ApiError(
        "Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.",
        0
      );
    }

    if (status === 401) {
      return new ApiError(
        data?.message || "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
        status
      );
    }

    if (status === 403) {
      return new ApiError(
        data?.message || "Anda tidak memiliki izin untuk melakukan tindakan ini.",
        status,
        data?.errors,
        data?.code
      );
    }

    if (status === 404) {
      return new ApiError(
        data?.message || "Data yang diminta tidak ditemukan.",
        status
      );
    }

    if (status === 409) {
      return new ApiError(
        data?.message || "Terjadi konflik data. Periksa kembali data yang dikirim.",
        status
      );
    }

    if (status === 413) {
      return new ApiError(
        "Ukuran file melebihi batas maksimal 5 MB.",
        status
      );
    }

    if (status === 415) {
      return new ApiError(
        "Format file tidak didukung. Gunakan file PDF, DOC, atau DOCX.",
        status
      );
    }

    if (status === 429) {
      return new ApiError(
        "Terlalu banyak permintaan. Tunggu sebentar sebelum mencoba lagi.",
        status
      );
    }

    if (status >= 500) {
      return new ApiError(
        "Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.",
        status
      );
    }

    return new ApiError(
      data?.message || "Permintaan gagal. Periksa kembali input Anda.",
      status,
      data?.errors,
      data?.code
    );
  }

  if (error instanceof Error) {
    return new ApiError(error.message, 0);
  }

  return new ApiError("Terjadi kesalahan yang tidak terduga.", 0);
}
