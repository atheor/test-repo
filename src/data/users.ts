export interface TestAccount {
  email: string;
  password: string;
}

/** Seeded by the demo app; see app/server.mjs. */
export const ACTIVE_ACCOUNT: TestAccount = {
  email: "ada@example.com",
  password: "CorrectHorse42",
};

export const UNVERIFIED_ACCOUNT: TestAccount = {
  email: "grace@example.com",
  password: "CorrectHorse42",
};

export const DISABLED_ACCOUNT: TestAccount = {
  email: "alan@example.com",
  password: "CorrectHorse42",
};

export const UNKNOWN_EMAIL = "nobody@example.com";

export const VALID_NEW_PASSWORD = "FreshPassw0rd";
