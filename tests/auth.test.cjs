"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dealer = {
  id: "dealer-1", dealerId: "DL001", name: "Test Motors", brand: "Hero",
  state: "Telangana", stateCode: "36", address: "Nizamabad",
};
const expiry = () => new Date(Date.now() + 3_600_000).toISOString();
const response = (data, status = 200) => ({
  ok: status >= 200 && status < 300, status,
  json: async () => data,
});

function harness(fetchHandler, savedSession) {
  const elements = new Map();
  const events = new Map();
  const get = id => {
    if (!elements.has(id)) {
      elements.set(id, {
        id, hidden: false, disabled: false, value: "", textContent: "",
        src: "", listeners: new Map(),
        addEventListener(name, handler) { this.listeners.set(name, handler); },
        removeAttribute(name) { delete this[name]; },
        showModal() { this.open = true; },
      });
    }
    return elements.get(id);
  };
  const sessionData = new Map();
  if (savedSession) sessionData.set("ndc_hrinvoice_session_v1", JSON.stringify(savedSession));
  const store = {
    getItem: key => sessionData.get(key) || null,
    setItem: (key, value) => sessionData.set(key, value),
    removeItem: key => sessionData.delete(key),
  };
  const window = {
    restoreCalls: 0,
    restoreHRInvoiceDealerDraft() { this.restoreCalls++; return Promise.resolve(); },
    resetHRInvoiceDraft() {},
    updateHRInvoiceDealerPreview() {},
  };
  const document = {
    getElementById: get,
    querySelector: selector => selector === ".hero-app-promo" ? get("promo") : null,
    addEventListener: (event, callback) => events.set(event, callback),
  };
  const safeTimeout = (callback, delay) => {
    const handle = setTimeout(callback, delay);
    if (delay > 1000) handle.unref();
    return handle;
  };
  const context = {
    window, document, sessionStorage: store, fetch: fetchHandler,
    AbortController, setTimeout: safeTimeout, clearTimeout,
    notifyError() {}, notifySuccess() {}, Date, console,
  };
  vm.runInNewContext(
    fs.readFileSync(path.resolve(__dirname, "../auth.js"), "utf8"),
    context, { filename: "auth.js" }
  );
  events.get("DOMContentLoaded")();
  return {
    get, store, window,
    submit() {
      return get("hrLoginForm").listeners.get("submit")({ preventDefault() {} });
    },
  };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test("login unlocks workspace without waiting for draft or stamp", async () => {
  let completeDraft;
  const draftPending = new Promise(resolve => { completeDraft = resolve; });
  const h = harness(async url => {
    if (url.endsWith("/auth/login")) return response({ token: "valid-token", expiresAt: expiry(), dealer });
    if (url.endsWith("/stamp")) return response({ stampUrl: "https://example.test/stamp.png" });
    if (url.endsWith("/auth/me")) return response({ expiresAt: expiry(), dealer });
    throw new Error("Unexpected request: " + url);
  });
  h.window.restoreHRInvoiceDealerDraft = () => { h.window.restoreCalls++; return draftPending; };
  await tick();
  assert.equal(h.get("hrLoginScreen").hidden, false);
  h.get("hrUsername").value = "tester";
  h.get("hrPassword").value = "secure-password";
  await h.submit();
  assert.equal(h.get("hrPageLoading").hidden, true);
  assert.equal(h.get("hrAppShell").hidden, false);
  await tick();
  assert.equal(h.window.restoreCalls, 1);
  assert.equal(h.get("signStampImage").src, "https://example.test/stamp.png");
  assert.equal(h.window.HRInvoiceAuth.getDealer().stampUrl, "https://example.test/stamp.png");
  assert.ok(h.store.getItem("ndc_hrinvoice_session_v1"));
  await h.window.HRInvoiceAuth.verify();
  assert.equal(h.window.HRInvoiceAuth.getDealer().stampUrl, "https://example.test/stamp.png");
  completeDraft();
});

test("existing session shows workspace before slow draft restoration completes", async () => {
  const h = harness(async url => {
    if (url.endsWith("/auth/me")) return response({ expiresAt: expiry(), dealer });
    if (url.endsWith("/stamp")) return response({ stampUrl: "" });
    throw new Error("Unexpected request: " + url);
  }, { token: "previous-token", expiresAt: expiry() });
  h.window.restoreHRInvoiceDealerDraft = () => { h.window.restoreCalls++; return new Promise(() => {}); };
  await tick();
  assert.equal(h.get("hrPageLoading").hidden, true);
  assert.equal(h.get("hrAppShell").hidden, false);
  assert.equal(h.window.restoreCalls, 1);
});

test("revoked session is cleared instead of being trusted locally", async () => {
  const h = harness(async url => {
    if (url.endsWith("/auth/me")) return response({ error: "Revoked" }, 401);
    throw new Error("Unexpected request");
  }, { token: "revoked-token", expiresAt: expiry() });
  await tick();
  assert.equal(h.get("hrLoginScreen").hidden, false);
  assert.equal(h.get("hrAppShell").hidden, true);
  assert.equal(h.store.getItem("ndc_hrinvoice_session_v1"), null);
});

test("request timeout includes waiting for response JSON body", async () => {
  const h = harness(async (url, options) => {
    if (url.endsWith("/api/hrinvoice/draft")) return {
      ok: true, status: 200,
      json: () => new Promise((_resolve, reject) => {
        options.signal.addEventListener("abort", () => {
          const error = new Error("Aborted");
          error.name = "AbortError";
          reject(error);
        }, { once: true });
      }),
    };
    throw new Error("Unexpected request");
  });
  await tick();
  await assert.rejects(
    h.window.HRInvoiceAuth.request("/api/hrinvoice/draft", { timeoutMs: 30 }),
    /did not respond in time/
  );
});
