/**
 * Demo application under test — a self-contained password-reset flow.
 *
 * Deliberately small: enough surface for page objects, flows, an email
 * assertion, and a crawlable link graph. State is in memory and resets with
 * the process, so every run starts from a known baseline.
 *
 *   node app/server.mjs           # http://localhost:5199
 */
import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? 5199);
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const accounts = new Map([
  ["ada@example.com", { password: "CorrectHorse42", state: "active" }],
  ["grace@example.com", { password: "CorrectHorse42", state: "unverified" }],
  ["alan@example.com", { password: "CorrectHorse42", state: "disabled" }],
]);

/** email -> [{ subject, body, link, sentAt }] */
const mailbox = new Map();
/** token -> { email, issuedAt, used } */
const tokens = new Map();

const GENERIC_MESSAGE = "If that address has an account, we've sent a reset link";

function page(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title></head>
<body><header><a href="/">Acme Accounts</a></header><main><h1>${title}</h1>${body}</main></body></html>`;
}

function send(res, status, html) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
}

function sendJson(res, status, data) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(data));
}

function issueToken(email) {
  for (const [value, token] of tokens) {
    if (token.email === email && !token.used) tokens.delete(value);
  }
  const value = `tok_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  tokens.set(value, { email, issuedAt: Date.now(), used: false });
  return value;
}

function deliverResetEmail(email) {
  const token = issueToken(email);
  const link = `/reset-password?token=${token}`;
  const messages = mailbox.get(email) ?? [];
  messages.push({ subject: "Reset your password", link, sentAt: new Date().toISOString() });
  mailbox.set(email, messages);
}

function deliverConfirmationEmail(email) {
  const messages = mailbox.get(email) ?? [];
  messages.push({
    subject: "Your password was changed",
    link: "/support",
    sentAt: new Date().toISOString(),
  });
  mailbox.set(email, messages);
}

function validatePassword(password, confirm) {
  if (password.length < 12 || password.length > 64) {
    return "Password must be 12-64 characters";
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return "Password must contain at least one letter and one digit";
  }
  if (password !== confirm) return "Passwords do not match";
  return null;
}

async function readForm(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return new URLSearchParams(Buffer.concat(chunks).toString());
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const path = url.pathname;

  if (path === "/health") return sendJson(res, 200, { status: "ok" });

  if (path === "/_mailbox") {
    const email = url.searchParams.get("email") ?? "";
    return sendJson(res, 200, { email, messages: mailbox.get(email) ?? [] });
  }

  if (path === "/_reset" && req.method === "POST") {
    mailbox.clear();
    tokens.clear();
    return sendJson(res, 200, { reset: true });
  }

  if (path === "/") {
    return send(res, 200, page("Sign in", `
      <form method="post" action="/login">
        <label>Email <input type="email" name="email" /></label>
        <label>Password <input type="password" name="password" /></label>
        <button type="submit">Sign in</button>
      </form>
      <a href="/forgot-password">Forgot your password?</a>`));
  }

  if (path === "/forgot-password") {
    if (req.method === "POST") {
      const form = await readForm(req);
      const email = (form.get("email") ?? "").trim().toLowerCase();
      const account = accounts.get(email);
      if (account && account.state === "active") deliverResetEmail(email);
      return send(res, 200, page("Check your email",
        `<p data-testid="generic-message">${GENERIC_MESSAGE}</p><a href="/">Back to sign in</a>`));
    }
    return send(res, 200, page("Forgot password", `
      <form method="post" action="/forgot-password">
        <label>Email <input type="email" name="email" data-testid="email" required /></label>
        <button type="submit" data-testid="submit">Send reset link</button>
      </form>
      <a href="/">Back to sign in</a>`));
  }

  if (path === "/reset-password") {
    const value = url.searchParams.get("token") ?? "";
    const token = tokens.get(value);
    const expired = !token || token.used || Date.now() - token.issuedAt > TOKEN_TTL_MS;

    if (req.method === "POST") {
      if (expired) {
        res.writeHead(400, { "content-type": "text/html; charset=utf-8" });
        return res.end(page("Link expired",
          `<p data-testid="error">This reset link has expired. Request a new one.</p>
           <a href="/forgot-password">Request a new link</a>`));
      }
      const form = await readForm(req);
      const password = form.get("password") ?? "";
      const error = validatePassword(password, form.get("confirm") ?? "");
      if (error) {
        return send(res, 200, page("Choose a new password", `
          <p data-testid="error">${error}</p>
          <form method="post" action="/reset-password?token=${value}">
            <label>New password <input type="password" name="password" data-testid="password" /></label>
            <label>Confirm <input type="password" name="confirm" data-testid="confirm" /></label>
            <button type="submit" data-testid="submit">Set password</button>
          </form>`));
      }
      accounts.get(token.email).password = password;
      token.used = true;
      deliverConfirmationEmail(token.email);
      return send(res, 200, page("Password updated",
        `<p data-testid="success">Your password has been updated. All other sessions were signed out.</p>
         <a href="/">Back to sign in</a>`));
    }

    if (expired) {
      res.writeHead(400, { "content-type": "text/html; charset=utf-8" });
      return res.end(page("Link expired",
        `<p data-testid="error">This reset link has expired. Request a new one.</p>
         <a href="/forgot-password">Request a new link</a>`));
    }
    return send(res, 200, page("Choose a new password", `
      <form method="post" action="/reset-password?token=${value}">
        <label>New password <input type="password" name="password" data-testid="password" required /></label>
        <label>Confirm <input type="password" name="confirm" data-testid="confirm" required /></label>
        <button type="submit" data-testid="submit">Set password</button>
      </form>`));
  }

  if (path === "/support") {
    return send(res, 200, page("Support", `<p>Contact support at help@example.com</p><a href="/">Home</a>`));
  }

  if (path === "/login" && req.method === "POST") {
    return send(res, 200, page("Signed in", `<p data-testid="success">Welcome back</p>`));
  }

  res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
  res.end(page("Not found", `<p>No such page</p><a href="/">Home</a>`));
});

server.listen(PORT, () => console.log(`demo app listening on http://localhost:${PORT}`));
