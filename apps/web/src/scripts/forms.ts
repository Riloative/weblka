/**
 * Progressive enhancement for the forms that post to the forms API (apps/forms).
 * Runs in the browser. Kept dependency-free and small: it is the only script on most pages that have a form.
 */
const API = "/api/forms";

interface Challenge {
  algorithm: string;
  challenge: string;
  maxnumber: number;
  salt: string;
  signature: string;
}

const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

/**
 * Solves an ALTCHA proof-of-work challenge: finds the number n for which SHA-256(salt + n) equals the challenge.
 * This is the spam protection; it replaces a third-party CAPTCHA and asks nothing of the visitor.
 */
export async function solve(ch: Challenge): Promise<string | null> {
  const enc = new TextEncoder();
  for (let n = 0; n <= ch.maxnumber; n++) {
    if (hex(await crypto.subtle.digest("SHA-256", enc.encode(ch.salt + n))) === ch.challenge) {
      return btoa(
        JSON.stringify({
          algorithm: ch.algorithm,
          challenge: ch.challenge,
          number: n,
          salt: ch.salt,
          signature: ch.signature,
        }),
      );
    }
  }
  return null;
}

async function freshSolution(): Promise<string | null> {
  const res = await fetch(`${API}/challenge`, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  return solve((await res.json()) as Challenge);
}

function post(path: string, body: unknown): Promise<Response> {
  return fetch(`${API}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
}

function show(status: HTMLElement, key: string, state: "busy" | "ok" | "error"): void {
  status.textContent = status.dataset[key] ?? status.dataset.error ?? "";
  status.dataset.state = state;
}

function clearFieldErrors(form: HTMLFormElement): void {
  for (const el of form.querySelectorAll(".field-error")) el.remove();
  for (const el of form.querySelectorAll<HTMLElement>("[aria-invalid]")) {
    el.removeAttribute("aria-invalid");
    const rest = (el.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .filter((id) => id && !id.endsWith("-err"));
    if (rest.length) el.setAttribute("aria-describedby", rest.join(" "));
    else el.removeAttribute("aria-describedby");
  }
}

/** Marks the fields the server rejected, each with its own message, and moves focus to the first one. */
function showFieldErrors(form: HTMLFormElement, status: HTMLElement, fields: Record<string, string>): void {
  let first: HTMLElement | null = null;
  for (const [name, code] of Object.entries(fields)) {
    const input = form.querySelector<HTMLInputElement>(
      `:is(input, select, textarea)[name="${CSS.escape(name)}"]:not([type=hidden])`,
    );
    if (!input || input.type === "checkbox") continue;
    const msg = document.createElement("span");
    msg.className = "field-error";
    msg.id = `${input.id}-err`;
    msg.textContent =
      status.dataset[`field${code.charAt(0).toUpperCase()}${code.slice(1)}`] ??
      status.dataset.fieldInvalid ??
      "";
    input.after(msg);
    input.setAttribute("aria-invalid", "true");
    input.setAttribute(
      "aria-describedby",
      `${input.getAttribute("aria-describedby") ?? ""} ${msg.id}`.trim(),
    );
    // First in page order, whatever order the server listed them in.
    if (!first || input.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING) first = input;
  }
  status.textContent = (fields.list && status.dataset.fieldList) || (status.dataset.fields ?? "");
  status.dataset.state = "error";
  first?.focus();
}

function enhance(form: HTMLFormElement): void {
  const status = form.querySelector<HTMLElement>("[data-status]");
  const buttons = [...form.querySelectorAll<HTMLButtonElement>("button[type=submit]")];
  const name = form.dataset.form;
  if (!status || buttons.length === 0 || !name) return;
  const lock = (on: boolean) => {
    for (const b of buttons) b.disabled = on;
  };

  // Start the proof of work as soon as the visitor touches the form, so it is ready by the time they submit.
  let solution: Promise<string | null> | null = null;
  const prepare = () => (solution ??= freshSolution().catch(() => null));
  form.addEventListener("focusin", prepare, { once: true });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (buttons.some((b) => b.disabled)) return;
    // A form with several buttons (the yes/no rating) sends the one that was pressed.
    const pressed = event.submitter instanceof HTMLButtonElement ? event.submitter : null;
    void (async () => {
      clearFieldErrors(form);
      const data = new FormData(form);
      const body: Record<string, unknown> = Object.fromEntries(data);
      if (pressed?.name) body[pressed.name] = pressed.value;
      if (form.querySelector("[name=list]")) body.list = data.getAll("list");
      if (Array.isArray(body.list) && body.list.length === 0)
        return showFieldErrors(form, status, { list: "required" });

      let done = false;
      lock(true);
      show(status, "sending", "busy");
      try {
        const altcha = (await prepare()) ?? (await (solution = freshSolution()));
        if (!altcha) return show(status, "error", "error");
        let res = await post(`${name}/`, { ...body, altcha });
        let answer = (await res.json()) as { ok: boolean; error?: string; fields?: Record<string, string> };
        if (answer.error === "too_fast") {
          // Submitted within seconds of opening the form (autofill): wait out the minimum and send once more.
          await new Promise((r) => setTimeout(r, 3000));
          res = await post(`${name}/`, { ...body, altcha });
          answer = (await res.json()) as typeof answer;
        }
        if (answer.ok) {
          form.reset();
          solution = null;
          show(status, "ok", "ok");
          // A one-time form (rating) puts its buttons away once the answer is in.
          if ("once" in form.dataset) {
            done = true;
            form.querySelector<HTMLElement>("[data-buttons]")?.setAttribute("hidden", "");
          }
        } else if (answer.error === "validation" && answer.fields) {
          // The same solution stays valid until a post is accepted, so the visitor can correct and resend.
          showFieldErrors(form, status, answer.fields);
        } else {
          solution = null;
          show(
            status,
            answer.error === "rate" ? "rate" : answer.error === "unavailable" ? "unavailable" : "error",
            "error",
          );
        }
      } catch {
        solution = null;
        show(status, "error", "error");
      } finally {
        if (!done) lock(false);
      }
    })();
  });
}

export function enhanceForms(): void {
  for (const form of document.querySelectorAll<HTMLFormElement>("form[data-form]:not([data-enhanced])")) {
    form.dataset.enhanced = "";
    enhance(form);
  }
}

/** The page behind the link in the newsletter confirmation email. */
export function confirmNewsletter(): void {
  const status = document.querySelector<HTMLElement>("[data-confirm-status]");
  const button = document.querySelector<HTMLButtonElement>("[data-confirm-button]");
  if (!status || !button) return;
  const token = location.hash.slice(1);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return show(status, "missing", "error");
  // Take the token out of the address bar and history once it has been read.
  history.replaceState(null, "", location.pathname);
  button.hidden = false;
  button.addEventListener("click", () => {
    button.disabled = true;
    show(status, "sending", "busy");
    post("newsletter/confirm/", { token }).then(
      (res) => {
        if (res.ok) {
          button.hidden = true;
          show(status, "ok", "ok");
        } else if (res.status === 429) {
          button.disabled = false;
          show(status, "rate", "error");
        } else {
          button.hidden = res.status === 410;
          button.disabled = false;
          show(status, res.status === 410 ? "expired" : "error", "error");
        }
      },
      () => {
        button.disabled = false;
        show(status, "error", "error");
      },
    );
  });
}
