import type { Page, Locator } from "@playwright/test";

/** Locators and atomic actions for /reset-password. No assertions here. */
export class ResetPasswordPage {
  private readonly password: Locator;
  private readonly confirm: Locator;
  private readonly submitButton: Locator;
  private readonly error: Locator;
  private readonly success: Locator;

  constructor(private readonly page: Page) {
    this.password = page.getByTestId("password");
    this.confirm = page.getByTestId("confirm");
    this.submitButton = page.getByTestId("submit");
    this.error = page.getByTestId("error");
    this.success = page.getByTestId("success");
  }

  async openWithLink(link: string): Promise<void> {
    await this.page.goto(link);
  }

  async fillNewPassword(password: string, confirmation: string): Promise<void> {
    await this.password.fill(password);
    await this.confirm.fill(confirmation);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  /** Block until the server has rendered either outcome banner. */
  async waitForOutcome(): Promise<void> {
    await this.page
      .locator('[data-testid="success"], [data-testid="error"]')
      .first()
      .waitFor();
  }

  /** Empty string when the banner is absent — reading never blocks. */
  async readError(): Promise<string> {
    if ((await this.error.count()) === 0) return "";
    return (await this.error.textContent()) ?? "";
  }

  async readSuccess(): Promise<string> {
    if ((await this.success.count()) === 0) return "";
    return (await this.success.textContent()) ?? "";
  }
}
