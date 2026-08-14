import type { Page, APIRequestContext } from "@playwright/test";
import { ForgotPasswordPage } from "../pages/forgot-password.page";
import { ResetPasswordPage } from "../pages/reset-password.page";
import { MailboxClient } from "../support/mailbox";

/**
 * The password-reset journey.
 *
 * Flows own page objects and sequence them; specs call flows and assert on what
 * the flow returns. This is the only layer allowed to instantiate a page object.
 */
export class PasswordResetFlow {
  private readonly forgotPassword: ForgotPasswordPage;
  private readonly resetPassword: ResetPasswordPage;
  private readonly mailbox: MailboxClient;

  constructor(page: Page, request: APIRequestContext) {
    this.forgotPassword = new ForgotPasswordPage(page);
    this.resetPassword = new ResetPasswordPage(page);
    this.mailbox = new MailboxClient(request);
  }

  /** Request a reset and return the generic confirmation shown to the user. */
  async requestReset(address: string): Promise<string> {
    await this.forgotPassword.open();
    await this.forgotPassword.fillEmail(address);
    await this.forgotPassword.submit();
    return this.forgotPassword.readMessage();
  }

  async resetLinkFor(address: string): Promise<string | null> {
    return this.mailbox.latestResetLink(address);
  }

  async confirmationEmailCount(address: string): Promise<number> {
    const messages = await this.mailbox.messagesFor(address);
    return messages.filter((message) => message.subject === "Your password was changed").length;
  }

  /** Follow a reset link and submit a new password; returns the resulting banner. */
  async setNewPassword(
    link: string,
    password: string,
    confirmation: string = password,
  ): Promise<{ success: string; error: string }> {
    await this.resetPassword.openWithLink(link);
    await this.resetPassword.fillNewPassword(password, confirmation);
    await this.resetPassword.submit();
    await this.resetPassword.waitForOutcome();
    return {
      success: await this.resetPassword.readSuccess(),
      error: await this.resetPassword.readError(),
    };
  }

  async openResetLink(link: string): Promise<string> {
    await this.resetPassword.openWithLink(link);
    return this.resetPassword.readError();
  }

  async clearMailbox(): Promise<void> {
    await this.mailbox.clear();
  }
}
