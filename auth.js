"use strict";
// Dealer login/session gate. No self-registration or client-side dealer editing.
(function () {
  const API = "https://server.nextdimensioncustoms.in";
  const SESSION_KEY = "ndc_hrinvoice_session_v1";
  const locked = ["seller", "sellerAddress", "gstin", "sellerPhone", "sellerState", "stateCode", "dealer"];
  let token = "";
  let dealer = null;
  let expiresAt = 0;
  let expiryTimer;
  let sessionGeneration = 0;
  let stampPromise = Promise.resolve();
  let stampError = null;
  const $ = id => document.getElementById(id);

  let busy = false;
  function loading(message) {
    busy = !!message;
    $("hrPageLoading").hidden = !busy;
    if (busy) $("hrLoadingText").textContent = message;
  }
  function confirmLogout() {
    const dialog = $("hrLogoutDialog");
    return new Promise(resolve => {
      dialog.returnValue = "cancel";
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
      dialog.showModal();
    });
  }
  function clearSession() {
    sessionGeneration++;
    stampPromise = Promise.resolve();
    stampError = null;
    window.resetHRInvoiceDraft?.();
    token = "";
    dealer = null;
    expiresAt = 0;
    clearTimeout(expiryTimer);
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
    $("hrAppShell").hidden = true;
    $("hrLoginScreen").hidden = false;
    $("hrPassword").value = "";
    for (const id of locked) { if ($(id)) $(id).value = ""; }
    if ($("hrDealerLogo")) { $("hrDealerLogo").removeAttribute("src"); $("hrDealerLogo").hidden = true; }
    if ($("signStampImage")) $("signStampImage").removeAttribute("src");
  }

  async function request(path, options = {}) {
    const requestToken = token;
    const headers = { Accept: "application/json" };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (requestToken) headers.Authorization = "Bearer " + requestToken;
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs || (path.endsWith("/auth/me") ? 8000 : path.endsWith("/auth/login") ? 12000 : 15000);
    // Keep the deadline active through the response BODY, not just the headers.
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    let response, body;
    try {
      response = await fetch(API + path, {
        method: options.method || "GET", headers, cache: "no-store",
        keepalive: options.keepalive === true, signal: controller.signal,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
      try { body = await response.json(); }
      catch (error) {
        // Network aborts are not malformed JSON; never turn them into success.
        if (controller.signal.aborted || error?.name === "AbortError") throw error;
        body = {};
      }
    } catch (error) {
      if (error?.name === "AbortError") throw new Error("NDC Server did not respond in time. Please retry.");
      throw new Error("Cannot connect to NDC Server. Check your internet connection and try again.");
    } finally {
      clearTimeout(timeout);
    }
    if ((response.status === 401 || response.status === 403) &&
        !path.endsWith("/auth/login") && token === requestToken) {
      clearSession();
    }
    if (!response.ok) throw new Error(body.error || "Server request failed (" + response.status + ").");
    return body;
  }

  function loadStampInBackground() {
    const currentToken = token;
    const currentDealer = dealer?.id;
    stampError = null;
    stampPromise = request("/api/hrinvoice/stamp", { timeoutMs: 30000 }).then(result => {
      if (token !== currentToken || dealer?.id !== currentDealer) return;
      const stampUrl = typeof result.stampUrl === "string" ? result.stampUrl : "";
      dealer = Object.freeze({ ...dealer, stampUrl });
      const stamp = $("signStampImage");
      if (stamp) {
        if (stampUrl) stamp.src = stampUrl;
        else stamp.removeAttribute("src");
      }
      window.updateHRInvoiceDealerPreview?.();
    }).catch(error => {
      // A slow asset must not block login or invalidate an otherwise valid session.
      if (token === currentToken && dealer?.id === currentDealer && expiryCheck() && !dealer.stampUrl) {
        stampError = error;
        notifyError("Dealer stamp could not be loaded: " + error.message);
      }
    });
  }
  function loadDraftInBackground() {
    const generation = sessionGeneration;
    Promise.resolve().then(() => window.restoreHRInvoiceDealerDraft?.()).catch(error => {
      if (sessionGeneration === generation && expiryCheck())
        notifyError("Could not load saved invoice draft: " + error.message);
    });
  }
  function expiryCheck() {
    // An anonymous login form must never be reset by background checks.
    if (!token || !dealer) return false;
    if (Date.now() >= expiresAt) {
      clearSession();
      return false;
    }
    return true;
  }
  function applyDealer(record) {
    // Preserve the separately loaded stamp when /auth/me refreshes the identity.
    const existingStamp = dealer?.id === record.id ? dealer.stampUrl : "";
    dealer = Object.freeze({ ...record, stampUrl: record.stampUrl || existingStamp || "" });
    const mapping = {
      seller: record.name, sellerAddress: record.address, gstin: record.gstin,
      sellerPhone: record.phone, sellerState: record.state,
      stateCode: record.stateCode, dealer: "Authorized Dealer: " + record.brand,
    };
    for (const [id, val] of Object.entries(mapping)) {
      if ($(id)) { $(id).value = String(val || ""); $(id).readOnly = true; }
    }
    $("hrDealerIdentity").textContent = record.name + " · " + record.dealerId;
    $("hrSessionExpiry").textContent = "Session expires " + new Date(expiresAt).toLocaleString("en-IN");
    const logo = $("hrDealerLogo");
    if (logo) {
      if (record.logoUrl) { logo.src = record.logoUrl; logo.hidden = false; }
      else { logo.removeAttribute("src"); logo.hidden = true; }
    }
    const heroPromo = document.querySelector(".hero-app-promo");
    if (heroPromo) heroPromo.hidden = !/hero/i.test(record.brand || "");
    const stamp = $("signStampImage");
    if (stamp) {
      if (dealer.stampUrl) stamp.src = dealer.stampUrl;
      else stamp.removeAttribute("src");
    }
    if ($("supply")) $("supply").value = [record.state, record.stateCode].filter(Boolean).join(", ");
    $("hrLoginScreen").hidden = true;
    $("hrAppShell").hidden = false;
    if (typeof window.updateHRInvoiceDealerPreview === "function") window.updateHRInvoiceDealerPreview();
    clearTimeout(expiryTimer);
    expiryTimer = setTimeout(clearSession, Math.min(expiresAt - Date.now(), 2147483647));
  }
  async function restore() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (_) {}
    if (!saved || !saved.token || !(Date.parse(saved.expiresAt) > Date.now())) {
      clearSession();
      return;
    }
    token = saved.token;
    expiresAt = Date.parse(saved.expiresAt);
    try {
      const result = await request("/api/hrinvoice/auth/me");
      const serverExpiry = Date.parse(result.expiresAt);
      if (!Number.isFinite(serverExpiry) || serverExpiry <= Date.now()) {
        clearSession();
        throw new Error("Dealer session expired. Sign in again.");
      }
      expiresAt = Math.min(expiresAt, serverExpiry);
      applyDealer(result.dealer);
      loadDraftInBackground();
      loadStampInBackground();
    } catch (error) {
      clearSession();
      $("hrLoginError").textContent = error.message;
    }
  }
  document.addEventListener("DOMContentLoaded", () => {
    const shell = $("hrAppShell");
    if (shell) shell.hidden = true;
    $("hrLoginScreen").hidden = true;
    // Preserve the tab-scoped token until restore() validates it with the server.
    $("hrLoginForm").addEventListener("submit", async event => {
      event.preventDefault();
      const button = $("hrLoginButton");
      if (busy) return;
      button.disabled = true; $("hrLoginError").textContent = "";
      loading("Signing in…");
      try {
        const result = await request("/api/hrinvoice/auth/login", {
          method: "POST", body: { username: $("hrUsername").value.trim(), password: $("hrPassword").value },
        });
        token = result.token; expiresAt = Date.parse(result.expiresAt);
        if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) throw new Error("Invalid session expiry.");
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, expiresAt: result.expiresAt }));
        applyDealer(result.dealer);
        loadDraftInBackground();
        loadStampInBackground();
      } catch (error) { clearSession(); $("hrLoginError").textContent = error.message; notifyError(error.message); }
      finally { button.disabled = false; loading(""); }
    });
    $("hrLogout").addEventListener("click", async () => {
      if (busy || $("hrLogoutDialog").open || !(await confirmLogout())) return;
      loading("Saving settings and signing out…");
      try {
        if (token) {
          await window.flushHRInvoiceDraft?.();
          await request("/api/hrinvoice/auth/logout", { method: "POST", body: {} });
        }
        clearSession();
        notifySuccess("Signed out successfully.");
      } catch (error) { notifyError("Could not complete sign out: " + error.message); }
      finally { loading(""); }
    });
    loading("Checking session…");
    restore().finally(() => loading(""));

  });
  window.HRInvoiceAuth = {
    verify: async () => {
      if (!expiryCheck()) throw new Error("Dealer session expired. Sign in again.");
      const r = await request("/api/hrinvoice/auth/me");
      const nextExpiry = Date.parse(r.expiresAt);
      if (!Number.isFinite(nextExpiry) || nextExpiry <= Date.now()) {
        clearSession();
        throw new Error("Dealer session expired. Sign in again.");
      }
      expiresAt = Math.min(expiresAt, nextExpiry);
      applyDealer(r.dealer);
      // Printing must not race the independently fetched dealer stamp.
      await stampPromise;
      if (stampError && $("includeSignStamp")?.checked) {
        loadStampInBackground();
        await stampPromise;
        if (stampError) throw new Error("Dealer stamp unavailable. Retry before exporting.");
      }
      if (!expiryCheck()) throw new Error("Dealer session expired. Sign in again.");
      const stamp = $("signStampImage");
      if ($("includeSignStamp")?.checked && dealer.stampUrl && typeof stamp?.decode === "function") {
        await stamp.decode();
      }
      return dealer;
    },
    requireDealer: () => { if (!expiryCheck()) throw new Error("Dealer session expired. Sign in again."); return dealer; },
    request, isAuthenticated: expiryCheck,
    getDealer: () => dealer,
    reset: clearSession,
  };
})();