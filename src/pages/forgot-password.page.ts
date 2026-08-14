import type { Page, Locator } from "@playwright/test";

/**
 * Locators and atomic actions for /forgot-password.
 * Page objects never assert — flows orchestrate, specs assert.
 */
export class ForgotPasswordPage {
  private readonly email: Locator;
  private readonly submitButton: Locator;
  private readonly genericMessage: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByTestId("email");
    this.submitButton = page.getByTestId("submit");
    this.genericMessage = page.getByTestId("generic-message");
  }

  async open(): Promise<void> {
    await this.page.goto("/forgot-password");
  }

  async fillEmail(address: string): Promise<void> {
    await this.email.fill(address);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async readMessage(): Promise<string> {
    return (await this.genericMessage.textContent()) ?? "";
  }
}
