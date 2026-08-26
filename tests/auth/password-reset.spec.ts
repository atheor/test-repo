import { test, expect } from "../../src/fixtures/test-fixtures";
import { ACTIVE_ACCOUNT, UNKNOWN_EMAIL, VALID_NEW_PASSWORD } from "../../src/data/users";

/**
 * Reference spec: flow calls plus assertions only. Kept green so the platform's
 * dry-run gate has a known-good baseline to compare a generated spec against.
 *
 * This journey belongs to the local demo app, not to the Swag Labs system under
 * test, so it pins its own baseURL rather than inheriting the project default.
 * Both `page` and `request` resolve relative URLs against it, which is what
 * keeps the mailbox endpoints pointed at the demo app.
 */
test.use({ baseURL: process.env.DEMO_APP_URL ?? "http://localhost:5199" });

test.describe("password reset", () => {
  test("an active account receives a reset link and can set a new password", async ({
    passwordReset,
  }) => {
    const message = await passwordReset.requestReset(ACTIVE_ACCOUNT.email);
    expect(message).toContain("we've sent a reset link");

    const link = await passwordReset.resetLinkFor(ACTIVE_ACCOUNT.email);
    expect(link).not.toBeNull();

    const result = await passwordReset.setNewPassword(link!, VALID_NEW_PASSWORD);
    expect(result.success).toContain("Your password has been updated");
    expect(await passwordReset.confirmationEmailCount(ACTIVE_ACCOUNT.email)).toBe(1);
  });

  test("an unknown address gets the same message and no email", async ({ passwordReset }) => {
    const message = await passwordReset.requestReset(UNKNOWN_EMAIL);
    expect(message).toContain("we've sent a reset link");
    expect(await passwordReset.resetLinkFor(UNKNOWN_EMAIL)).toBeNull();
  });

  test("a password shorter than 12 characters is rejected with the failing rule", async ({
    passwordReset,
  }) => {
    await passwordReset.requestReset(ACTIVE_ACCOUNT.email);
    const link = await passwordReset.resetLinkFor(ACTIVE_ACCOUNT.email);

    const result = await passwordReset.setNewPassword(link!, "Short1");
    expect(result.error).toContain("12-64 characters");
  });

  test("a reset token cannot be reused once the password is changed", async ({
    passwordReset,
  }) => {
    await passwordReset.requestReset(ACTIVE_ACCOUNT.email);
    const link = await passwordReset.resetLinkFor(ACTIVE_ACCOUNT.email);

    await passwordReset.setNewPassword(link!, VALID_NEW_PASSWORD);
    const secondAttempt = await passwordReset.openResetLink(link!);
    expect(secondAttempt).toContain("expired");
  });
});
