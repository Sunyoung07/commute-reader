// 도메인 에러 — server·client 양쪽에서 공통 사용.
// Design Ref: §4.3, §6.1 — 에러 코드 7종 + HTTP status 매핑.

export const ErrorCode = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  KEEP_LIMIT_REACHED: "KEEP_LIMIT_REACHED",
  DUPLICATE_KEEP: "DUPLICATE_KEEP",
  EXTERNAL_API_TIMEOUT: "EXTERNAL_API_TIMEOUT",
  EXTERNAL_API_ERROR: "EXTERNAL_API_ERROR",
  EMPTY_QUEUE: "EMPTY_QUEUE",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCodeKey = keyof typeof ErrorCode;

const STATUS_MAP: Record<ErrorCodeKey, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  KEEP_LIMIT_REACHED: 409,
  DUPLICATE_KEEP: 409,
  EXTERNAL_API_TIMEOUT: 504,
  EXTERNAL_API_ERROR: 502,
  EMPTY_QUEUE: 400,
  INTERNAL_ERROR: 500,
};

export type ErrorBody = {
  error: {
    code: ErrorCodeKey;
    message: string;
    details?: Record<string, unknown>;
    suggestion?: string;
  };
};

export class AppError extends Error {
  readonly code: ErrorCodeKey;
  readonly status: number;
  readonly details?: Record<string, unknown>;
  readonly suggestion?: string;

  constructor(
    code: ErrorCodeKey,
    message: string,
    opts?: { details?: Record<string, unknown>; suggestion?: string }
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS_MAP[code];
    this.details = opts?.details;
    this.suggestion = opts?.suggestion;
  }

  toJSON(): ErrorBody {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details ? { details: this.details } : {}),
        ...(this.suggestion ? { suggestion: this.suggestion } : {}),
      },
    };
  }
}

export function isAppError(e: unknown): e is AppError {
  return e instanceof AppError;
}
