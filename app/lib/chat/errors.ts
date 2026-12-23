export type ChatGatewayErrorCode =
  | "invalid_request"
  | "origin_not_allowed"
  | "invalid_messages"
  | "consent_required"
  | "guest_session_required"
  | "model_not_found"
  | "quota_exceeded"
  | "provider_unavailable"
  | "provider_invalid_response"
  | "gateway_not_configured"
  | "provider_timeout"
  | "payload_too_large";

export type ChatGatewayErrorOptions = {
  status: number;
  retryable: boolean;
  retryAfterSeconds?: number;
};

export class ChatGatewayError extends Error {
  readonly code: ChatGatewayErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;

  constructor(
    code: ChatGatewayErrorCode,
    message: string,
    options: ChatGatewayErrorOptions,
  ) {
    super(message);
    this.name = "ChatGatewayError";
    this.code = code;
    this.status = options.status;
    this.retryable = options.retryable;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export function invalidRequest(message = "درخواست چت معتبر نیست."): ChatGatewayError {
  return new ChatGatewayError("invalid_request", message, {
    status: 400,
    retryable: false,
  });
}
