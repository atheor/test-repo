import { test as base } from "@playwright/test";
import { PasswordResetFlow } from "../flows/password-reset.flow";

/**
 * Specs receive flows, never page objects — that is what keeps the layer rule
 * enforceable by inspection: a spec that needs a page object would have to
 * instantiate one, and the platform's static check rejects that.
 */
export interface SuiteFixtures {
  passwordReset: PasswordResetFlow;
}

export const test = base.extend<SuiteFixtures>({
  passwordReset: async ({ page, request }, use) => {
    const flow = new PasswordResetFlow(page, request);
    await flow.clearMailbox();
    await use(flow);
  },
});

export { expect } from "@playwright/test";
