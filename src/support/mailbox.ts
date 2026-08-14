import type { APIRequestContext } from "@playwright/test";

export interface MailboxMessage {
  subject: string;
  link: string;
  sentAt: string;
}

/**
 * Reads the demo app's inbox endpoint. Stands in for the real mail provider so
 * email-dependent journeys stay assertable without leaving the suite.
 */
export class MailboxClient {
  constructor(private readonly request: APIRequestContext) {}

  async messagesFor(address: string): Promise<MailboxMessage[]> {
    const response = await this.request.get(`/_mailbox?email=${encodeURIComponent(address)}`);
    const body = (await response.json()) as { messages: MailboxMessage[] };
    return body.messages;
  }

  async latestResetLink(address: string): Promise<string | null> {
    const messages = await this.messagesFor(address);
    const resets = messages.filter((message) => message.subject === "Reset your password");
    return resets.length > 0 ? resets[resets.length - 1].link : null;
  }

  async clear(): Promise<void> {
    await this.request.post("/_reset");
  }
}
