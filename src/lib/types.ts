export type FetchStatus =
  | "success"
  | "token_expired"
  | "token_scope_mismatch"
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

/** One mail in the mailbox list returned to the line supplier only. */
export interface MailboxMessage extends MailMessage {
  folder: "inbox" | "junk";
  /** OTP found inside this specific message, if any. */
  code?: string;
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
  /**
   * Latest mails (inbox + junk, newest first, max 20). Shown only to the
   * person who supplied the account line; never stored or logged.
   * bodyText is capped (4000 chars) to keep bulk responses sane.
   */
  messages?: MailboxMessage[];
  errorCode?: string;
  retryAfterSeconds?: number;
}
