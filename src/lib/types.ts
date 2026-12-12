export type FetchStatus =
  | "success"
  | "token_expired"
  | "invalid"
  | "graph_error"
  | "no_code"
  | "rate_limited"
  | "network_error";

export type Confidence = "high" | "medium" | "low";

export interface MailMessage {
  fromName: string;
  fromAddress: string;
  subject: string;
  receivedAt: string; // ISO
  preview: string;
  bodyText: string;
}

export interface FetchResult {
  status: FetchStatus;
  email: string;
  code?: string;
  otherCodes?: string[];
  confidence?: Confidence;
  sender?: string;
  senderAddress?: string;
  subject?: string;
  receivedAt?: string;
  source?: "inbox" | "junk";
  preview?: string;
  errorCode?: string;
  retryAfterSeconds?: number;
}
