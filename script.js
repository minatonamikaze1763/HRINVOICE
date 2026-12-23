const $ = (id) => document.getElementById(id);

let forceReload = false;

/* ==========================================
   SESSION NOTIFICATION CENTER LOGIC
========================================== */
const notificationDump = [];

const notificationPanel = $("notificationPanel");
const notificationCenterBtn = $("notificationCenterBtn");
const notificationCount = $("notificationCount");
const notificationList = $("notificationList");
const notificationSummary = $("notificationSummary");

function logNotification(message, type = "info") {
  notificationDump.push({
    timestamp: new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }),
    type,
    message: String(message),
  });

  renderNotificationHistory();
}

function renderNotificationHistory() {
  if (!notificationList) return;

  const total = notificationDump.length;

  if (notificationCount) {
    notificationCount.textContent = total > 99 ? "99+" : String(total);
    notificationCount.classList.toggle("hidden", total === 0);
  }

  if (notificationSummary) {
    notificationSummary.textContent = `${total} notification${total === 1 ? "" : "s"} this session`;
  }

  notificationList.replaceChildren();

  if (total === 0) {
    const empty = document.createElement("div");
    empty.className = "notification-empty";
    empty.textContent = "No notifications yet.";
    notificationList.appendChild(empty);
    return;
  }

  // Newest notifications appear at the top.
  [...notificationDump].reverse().forEach((entry) => {
    const item = document.createElement("article");
    item.className = `notification-entry toast-${entry.type}`;

    const marker = document.createElement("span");
    marker.className = "notification-type-marker";

    const content = document.createElement("div");
    content.className = "notification-entry-content";

    const top = document.createElement("div");
    top.className = "notification-entry-top";

    const type = document.createElement("span");
    type.className = "notification-entry-type";
    type.textContent = entry.type;

    const time = document.createElement("time");
    time.className = "notification-entry-time";
    time.textContent = entry.timestamp;

    const message = document.createElement("div");
    message.className = "notification-entry-message";
    message.textContent = entry.message;

    top.append(type, time);
    content.append(top, message);
    item.append(marker, content);
    notificationList.appendChild(item);
  });
}

function openNotificationPanel() {
  if (!notificationPanel) return;

  notificationPanel.classList.remove("hidden");
  notificationCenterBtn?.setAttribute("aria-expanded", "true");
}

function closeNotificationPanel() {
  if (!notificationPanel) return;

  notificationPanel.classList.add("hidden");
  notificationCenterBtn?.setAttribute("aria-expanded", "false");
}

function toggleNotificationPanel() {
  if (!notificationPanel) return;

  if (notificationPanel.classList.contains("hidden")) {
    openNotificationPanel();
  } else {
    closeNotificationPanel();
  }
}

function clearNotificationDump() {
  notificationDump.length = 0;
  renderNotificationHistory();
}

notificationCenterBtn?.addEventListener("click", toggleNotificationPanel);

$("closeNotificationPanel")?.addEventListener("click", closeNotificationPanel);

$("clearNotificationHistory")?.addEventListener("click", () => {
  clearNotificationDump();
});

// Escape closes the panel.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeNotificationPanel();
  }
});

renderNotificationHistory();

let downloadToastTimer = null;
let downloadToastRemaining = 3000;
let downloadToastStartedAt = 0;
let downloadToastIsPaused = false;

function showDownloadToast(message, type = "success", duration = 3000) {
  const toast = $("downloadToast");
  const messageElement = $("downloadToastMessage");
  const iconElement = $("downloadToastIcon");
  const closeButton = $("closeDownloadToast");

  if (!toast || !messageElement || !iconElement || !closeButton) return;
  logNotification(message, type);
  const validTypes = ["info", "danger", "success", "loading"];
  if (!validTypes.includes(type)) type = "info";

  clearTimeout(downloadToastTimer);
  downloadToastTimer = null;

  downloadToastRemaining = Math.max(0, duration);
  downloadToastIsPaused = false;

  const icons = {
    info: "ℹ",
    danger: "✕",
    success: "✓",
    loading: "",
  };

  iconElement.textContent = icons[type];
  messageElement.textContent = message;

  toast.classList.remove(
    "hidden",
    "toast-active",
    "toast-info",
    "toast-danger",
    "toast-success",
    "toast-loading",
  );

  toast.classList.add(`toast-${type}`, "toast-active");

  if (type === "loading") {
    closeButton.classList.add("hidden");
    toast.classList.add("toast-persistent");
    return;
  }

  closeButton.classList.toggle("hidden", type === "info");
  toast.classList.remove("toast-persistent");

  // Only closable notifications pause on hover.
  if (type === "success" || type === "danger") {
    scheduleToastClose();
  } else {
    downloadToastTimer = setTimeout(hideDownloadToast, downloadToastRemaining);
  }
}

function scheduleToastClose() {
  clearTimeout(downloadToastTimer);

  if (downloadToastIsPaused) return;

  downloadToastStartedAt = Date.now();

  downloadToastTimer = setTimeout(() => {
    hideDownloadToast();
  }, downloadToastRemaining);
}

function pauseDownloadToast() {
  const toast = $("downloadToast");
  if (!toast || toast.classList.contains("hidden")) return;

  const isClosable =
    toast.classList.contains("toast-success") ||
    toast.classList.contains("toast-danger");

  if (!isClosable || downloadToastIsPaused) return;

  clearTimeout(downloadToastTimer);
  downloadToastTimer = null;

  const elapsed = Date.now() - downloadToastStartedAt;
  downloadToastRemaining = Math.max(0, downloadToastRemaining - elapsed);

  downloadToastIsPaused = true;
}

function resumeDownloadToast() {
  const toast = $("downloadToast");
  if (!toast || toast.classList.contains("hidden")) return;
  if (!downloadToastIsPaused) return;

  downloadToastIsPaused = false;
  scheduleToastClose();
}

function hideDownloadToast() {
  const toast = $("downloadToast");

  clearTimeout(downloadToastTimer);
  downloadToastTimer = null;
  downloadToastIsPaused = false;
  downloadToastRemaining = 3000;

  if (!toast) return;

  toast.classList.add("hidden");
  toast.classList.remove("toast-active", "toast-persistent");
}

// Attach hover and close handlers once the elements exist.
const downloadToastElement = $("downloadToast");
const closeDownloadToast = $("closeDownloadToast");

if (downloadToastElement) {
  downloadToastElement.addEventListener("mouseenter", pauseDownloadToast);

  downloadToastElement.addEventListener("mouseleave", resumeDownloadToast);
}

if (closeDownloadToast) {
  closeDownloadToast.onclick = hideDownloadToast;
}

function notifySuccess(message, duration = 3000) {
  showDownloadToast(message, "success", duration);
}

function notifyError(message, duration = 5000) {
  showDownloadToast(message, "danger", duration);
}

function notifyInfo(message, duration = 3000) {
  showDownloadToast(message, "info", duration);
}

function notifyLoading(message) {
  showDownloadToast(message, "loading");
}

function notifyDraftSaved() {
  notifySuccess("Invoice draft saved");
}

function notifyDraftRestored() {
  notifyInfo("Previous invoice details restored");
}

function notifyPDFReady(filename) {
  notifySuccess(`Download started: ${filename}`);
}

function notifyImportError(message) {
  notifyError(`Import failed: ${message}`, 5000);
}

const money = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);
const value = (id) => $(id).value.trim();
const safe = (id, text) => {
  $(id).textContent = text || "—";
};
/* ==========================================
   INPUT SANITIZATION — TOP LEVEL
========================================== */

function normalizeInvoiceNumber() {
  const field = $("invoiceNo");
  if (!field) return;

  field.value = field.value.replace(/\D/g, "").slice(0, 4);
  field.maxLength = 4;
  field.inputMode = "numeric";
}

// Name and S/O: English letters and spaces only.
function sanitizeNameField(field) {
  field.value = field.value.replace(/[^a-zA-Z ]/g, "").replace(/\s{2,}/g, " ");
}

// Mobile: numbers only, plus sign allowed only at the beginning.
function sanitizeMobileField(field) {
  const raw = field.value;

  const digits = raw.replace(/\D/g, "").slice(0, 10);
  const hasLeadingPlus = raw.trimStart().startsWith("+");

  field.value = (hasLeadingPlus ? "+" : "") + digits;
}

function installInputSanitizers() {
  const invoiceNumberField = $("invoiceNo");

  if (invoiceNumberField) {
    invoiceNumberField.addEventListener("input", normalizeInvoiceNumber);
    normalizeInvoiceNumber();
  }

  ["customer", "relation"].forEach((id) => {
    const field = $(id);
    if (!field || field.dataset.sanitizerInstalled) return;

    field.dataset.sanitizerInstalled = "true";

    field.addEventListener("input", () => {
      const oldValue = field.value;
      const cursor = field.selectionStart;

      sanitizeNameField(field);

      // Keep the cursor near its original position.
      if (oldValue !== field.value && cursor !== null) {
        const cleanedBeforeCursor = oldValue
          .slice(0, cursor)
          .replace(/[^a-zA-Z ]/g, "")
          .replace(/\s{2,}/g, " ");

        const newPosition = Math.min(
          cleanedBeforeCursor.length,
          field.value.length,
        );

        field.setSelectionRange(newPosition, newPosition);
      }

      update();
      scheduleInvoiceDraftSave();
      updatePageTitle();
    });

    // Also sanitize pasted or restored values.
    sanitizeNameField(field);
  });

  const phoneField = $("phone");

  if (phoneField && !phoneField.dataset.sanitizerInstalled) {
    phoneField.dataset.sanitizerInstalled = "true";

    phoneField.addEventListener("input", () => {
      sanitizeMobileField(phoneField);
      update();
      scheduleInvoiceDraftSave();
    });

    sanitizeMobileField(phoneField);
  }

  update();
}

// Install after the HTML fields exist.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", installInputSanitizers, {
    once: true,
  });
} else {
  installInputSanitizers();
}
function numberToWords(num) {
  num = Math.round(num);
  if (num === 0) return "Zero";
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function under1000(n) {
    let s = "";
    if (n >= 100) {
      s += ones[Math.floor(n / 100)] + " Hundred";
      n %= 100;
      if (n) s += " ";
    }
    if (n >= 20) {
      s += tens[Math.floor(n / 10)];
      if (n % 10) s += " " + ones[n % 10];
    } else if (n > 0) s += ones[n];
    return s;
  }
  let parts = [];
  const units = [
    [10000000, "Crore"],
    [100000, "Lakh"],
    [1000, "Thousand"],
    [1, ""],
  ];
  for (const [v, u] of units) {
    if (num >= v) {
      const q = Math.floor(num / v);
      parts.push(under1000(q) + (u ? " " + u : ""));
      num %= v;
    }
  }
  return parts.join(" ");
}
function update() {
  const ex = Math.max(0, parseFloat(value("exShowroom")) || 0);
  const cr = Math.max(0, parseFloat(value("cgstRate")) || 0),
    sr = Math.max(0, parseFloat(value("sgstRate")) || 0);
  // Ex-showroom price is treated as tax-inclusive; split it using the entered GST rates.
  const taxable = ex / (1 + (cr + sr) / 100);
  const cgst = (taxable * cr) / 100,
    sgst = (taxable * sr) / 100;
  const total = taxable + cgst + sgst;
  const fmtDate = value("date")
    ? new Date(value("date")).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
  // Render registered seller identity from the authenticated server response,
  // never from editable DOM fields or saved drafts.
  const registeredDealer = window.HRInvoiceAuth?.getDealer();
  safe("pSeller", registeredDealer?.name || "");
  safe("pSellerAddress", registeredDealer?.address || "");
  safe("pSellerState", registeredDealer ? registeredDealer.state + " • State Code: " + registeredDealer.stateCode : "");
  safe("pDealer", registeredDealer ? "Authorized Dealer: " + registeredDealer.brand : "");
  safe("pGSTIN", registeredDealer ? "GSTIN: " + registeredDealer.gstin : "");
  safe("pSellerPhone", registeredDealer?.phone ? "Contact # " + registeredDealer.phone : "");
  safe("pInvoiceNo", (registeredDealer?.invoicePrefix || "") + value("invoiceNo"));
  safe("pDate", fmtDate);
  safe("pSupply", registeredDealer ? [registeredDealer.state, registeredDealer.stateCode].filter(Boolean).join(", ") : "");
  safe("pContactId", value("contactId"));
  safe("pCustomer", value("customer"));
  safe("pRelation", value("relation"));
  safe("pAddress", value("address"));
  safe("pPhone", value("phone"));
  safe("pPayment", value("payment"));
  safe("pStateCode", registeredDealer?.stateCode || "");
  safe("pModel", value("model"));
  safe("pVariantCode", value("variantCode"));
  safe("pVariantName", value("variantName"));
  safe("pColour", value("colour"));
  safe("pHsn", value("hsn"));
  safe("pUom", value("uom"));
  safe("pEngine", value("engine"));
  safe("pChassis", value("chassis"));
  safe("pCgstRate", cr + "%");
  safe("pSgstRate", sr + "%");
  safe("pTaxable", money(taxable));
  safe("pSubtotal", money(taxable));
  safe("pTaxable2", money(taxable));
  safe("pCgst", money(cgst));
  safe("pSgst", money(sgst));
  safe(
    "pCgstLabel",
    "CGST on " +
      taxable.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
  );
  safe(
    "pSgstLabel",
    "SGST on " +
      taxable.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
  );
  safe("pExShowroom", money(ex));
  safe("pGrand", money(total));
  safe("pWords", "Rupees " + numberToWords(total) + " Only");
  safe("pNote", value("note"));
  safe("pRemarks", value("remarks"));
  safe("pSignSeller", registeredDealer?.name || "");
  $("calcSummary").textContent =
    ex > 0
      ? `Calculated taxable value: ${money(taxable)} • CGST: ${money(cgst)} • SGST: ${money(sgst)} • Total: ${money(total)}`
      : "Enter ex-showroom price to calculate tax breakup.";
}

/* Keep the invoice preview synchronized with form fields */
document.querySelectorAll("#hrAppShell input, #hrAppShell textarea, #hrAppShell select").forEach((el) => {
  el.addEventListener("input", update);
  el.addEventListener("change", update);
});

/* ==========================================
   REQUIRED FIELD VALIDATION
========================================== */

function validateInvoiceFields() {
  const requiredFields = [
    ["customer", "Customer name"],
    ["relation", "Customer S/O or relation"],
    ["address", "Customer address"],
    ["phone", "Customer phone"],
    ["date", "Invoice date"],
    ["invoiceNo", "Invoice number"],
    ["payment", "Hypothecation / payment method"],
    ["supply", "Place of supply"],
    ["model", "Vehicle model"],
    ["variantCode", "Variant code"],
    ["variantName", "Variant name / description"],
    ["colour", "Vehicle colour"],
    ["hsn", "HSN code"],
    ["uom", "UOM"],
    ["engine", "Engine number"],
    ["chassis", "Chassis number"],
    ["exShowroom", "Ex-showroom price"],
    ["cgstRate", "CGST rate"],
    ["sgstRate", "SGST rate"],
  ];

  const missing = [];

  for (const [id, label] of requiredFields) {
    const el = $(id);

    if (!el || !el.value.trim()) {
      missing.push(label);
    }
  }

  // Validate the payment dropdown.
  if (!$("payment").value) {
    if (!missing.includes("Hypothecation / payment method")) {
      missing.push("Hypothecation / payment method");
    }
  }
  // Validate customer phone number (exactly 10 digits).
  const phone = value("phone").replace(/\D/g, "");

  if (value("phone").trim() && phone.length !== 10) {
    missing.push("Customer phone must contain exactly 10 digits");
  }
  // Validate the date.
  if (value("date") && Number.isNaN(Date.parse(value("date")))) {
    missing.push("Valid invoice date");
  }

  // Validate the ex-showroom price.
  const price = Number(value("exShowroom"));

  if (value("exShowroom") && (!Number.isFinite(price) || price <= 0)) {
    missing.push("Ex-showroom price must be greater than zero");
  }

  // Validate tax rates.
  for (const [id, label] of [
    ["cgstRate", "CGST rate"],
    ["sgstRate", "SGST rate"],
  ]) {
    const el = $(id);
    const rate = Number(value(id));

    if (
      el &&
      value(id) !== "" &&
      (!Number.isFinite(rate) ||
        rate < 0 ||
        rate > 100 ||
        el.validity.badInput ||
        el.validity.stepMismatch)
    ) {
      missing.push(label + " must be between 0 and 100");
    }
  }

  if (missing.length) {
    alert(
      "Invoice cannot be generated yet.\n\n" +
        "Please complete or correct these fields:\n\n" +
        [...new Set(missing)].map((item) => "• " + item).join("\n"),
    );

    // Focus the first missing field when possible.
    const firstMissing = requiredFields.find(
      ([id, label]) => missing.includes(label) && $(id) && !$(id).value.trim(),
    );

    if (firstMissing) {
      $(firstMissing[0]).focus();
    }

    return false;
  }

  return true;
}

/* ==========================================
   PRINT / SAVE PDF
========================================== */

$("printBtn").addEventListener("click", () => {
  if (!validateInvoiceFields()) return;

  update();
  window.print();
});

$("clearBtn").addEventListener("click", () => {
  if (!confirm("Are you sure you want to clear the form and reload?")) {
    notifyInfo("Form clearing cancelled");
    return;
  }

  notifyInfo("Clearing invoice form...");
  [
    "customer",
    "relation",
    "address",
    "phone",
    "model",
    "variantCode",
    "variantName",
    "colour",
    "engine",
    "chassis",
    "exShowroom",
    "payment",
    "insuranceIdv",
  ].forEach((id) => {
    const field = $(id);
    if (field) field.value = "";
  });

  // Reset the invoice date to the current local date and time
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());

  const dateField = $("date");

  if (dateField) {
    if (dateField.type === "datetime-local") {
      dateField.value = now.toISOString().slice(0, 16);
    } else if (dateField.type === "date") {
      dateField.value = now.toISOString().slice(0, 10);
    }
  }

  // Refresh the invoice preview after all field changes
  update();
  // Reload the page with a fresh invoice date and empty customer details.
  window.location.reload();
});

/* ==========================================
   FORM 22 + INVOICE ZIP GENERATOR
   Uses the existing 22.pdf template.
========================================== */

/*
  IMPORTANT:
  Fill the x and y coordinates after checking 22.pdf.

  PDF coordinate system:
  - x = distance from the left edge
  - y = distance from the bottom edge
  - Units = PDF points (72 points = 1 inch)

  The same coordinates are used on BOTH pages.
*/
const FORM22_COORDS = {
  model: {
    label: "Model",
    x: 351,
    y: 600,

    fontSize: 8,
  },

  variantDescription: {
    label: "Variant Description",
    x: 320,
    y: 585,
    fontSize: 8,
  },

  chassisNumber: {
    label: "Chassis Number",
    x: 358,
    y: 570,
    fontSize: 8,
  },

  engineNumber: {
    label: "Engine Number",
    x: 358,
    y: 550,
    fontSize: 8,
  },
};

/*
  Map the existing invoice input IDs to Form 22.
  No duplicate data-entry fields are needed.
*/
function getForm22Data() {
  return {
    model: ": " + value("model"),
    variantDescription: ": " + value("variantName"),
    chassisNumber: ": " + value("chassis"),
    engineNumber: ": " + value("engine"),
  };
}

/*
  Check that every coordinate has been configured.
  Prevents accidentally generating a blank or misplaced Form 22.
*/
function validateForm22Coordinates() {
  const missing = Object.entries(FORM22_COORDS)
    .filter(
      ([, position]) =>
        !Number.isFinite(position.x) || !Number.isFinite(position.y),
    )
    .map(([, position]) => position.label);

  if (missing.length) {
    throw new Error("Set the Form 22 coordinates first: " + missing.join(", "));
  }
}

/*
  Generate Form 22 using the original two-page PDF.
  Both pages receive the same four fields at the same
  coordinates. Existing printed copy labels and layout
  remain part of the original template.
*/
// Original Form 22 PDFs bundled for both file:// and HTTP(S) usage.
// Regenerate these strings whenever the source PDF templates change.
const FORM22_TEMPLATES = Object.freeze({
  petrol: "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",
  ev: "JVBERi0xLjYKJafj8fEKMiAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgNCAwIFIKL0Fjcm9Gb3JtIDUgMCBSCj4+CmVuZG9iagoxMCAwIG9iago8PAovRmlsdGVyIC9GbGF0ZURlY29kZQovTGVuZ3RoIDI4ODkKPj4Kc3RyZWFtDQp4nMVZW2/juBV+z6/g2zpArOFNlJQuCjiJM+PuxEkTT/pQFwvGZmzt2FJWkjOb/vp+pHwRFds7XWxRB4gvPDz8zv0cihKKv/uPJ9R9KGYnF6MT5j4zEjMeCJmQKIkCphgZLU8+XDOSkNHzSYecktEvJ/3Rya8nQgaSh26TiAKuiJQBjyMShSpQikywbbCk5Co/+XuTPWdJoKQiURQHIpYb9kw5/p9MkbsjtuTgRhPZJO/SgIZkNNmgofbzll7RIJS8Sd+5yav8Mi9ePMZCgHEUtxiHBxkLiVXu4e58rqaBx1TGIogUmOKdi2QrHHPC3Y9ufyg9+pCFQcRFk/6YcCGLgyhmTfLOZf7y5vFkigehCEmkYA8I6DBwEjsIKqnmPjXEYVQ0qY8hYDENBI+a5J2fghufZSKhR9akgWbZQZaJCqLIw9t5qPLMnPmOAL9Jvh8o5zxgLaBXZjFPu3/T6cuq8HmDKEoSnzc74mNRQLkHpfMpnc2/6bcW5gSYWdLSBD/oYhSYpc/3aq6L1dwUuuW8YOzb+BhgIcE49HB0uj5DBG/Mv1u7QkID0tcu45xR6itARGGQhG0FHOFrvTFuaVYXbzrTLR8Pg1jZXBMG8AlLJqJqTuCKpPYd0jQ22ViHfFwVM51npEsAl1J2Rvay5zg+gXolwjPmjv/dIq/IMA/EGXkwkyovuoyekUFWmVmhKzPFx+mqrIpUL0i/rPATCAdXl18+4zAckk6/6aLLZSIpWHypKl3or3OdTVsnQz0RYgfZKRRyd3KWB4RRbvEu8gUZd/q/veisTPNsfGqPXgTbUx/1NJ+CO/mYT+d42wo/0ovVV939yXLANzMv04XvBpwr5H7onyOjx2qtf0d+lZZVFZA7nU3mSz3XC6vMX3BM1RIgCSTwI1NRsQ7mOyBnUJc4YzTGe0LuB4PL26bGeoXRZ+RurkvTHQzW1iNt6w2NWRYw1hlphW8USOsNFOmxzor3+hddVlCvD46JQCFvKsSlLRIO3VswzM+ZT4d4obB/k+6sCfdOF1/PyI2eAsyLXpglDPKYLhZ6ZmCOB13N3/Srma7w8w1MrBf49XKeVlWeF/jN6rJIJ9X49Iz0MmckX6AItSayOJEtkrUXFHpqSj95c+CMEkaUioN4V214Xaq3r+vb+xuYtqUzgVyjiAqhM6U2VSJyW//ZIkWQJbxNWheUB2NIsVqYkiAdjDtsfDruzMan//I5CObqlZLQJ6u94v62d9X9x+396NNg2H94IJf9+9HgenDZG/VbOZTBuAJ7oYvIbb2GElu1Ae6KIqtwDuV8XReXL4sU3mpIlZP+Mi1tsBBYA1GclgZ5wlqmmPoVORIuUyrOUJRqzY87o5w8GQIOK8T50xup5gbGz1bPelKtClMQABosX/Kiqj/fmxksbApQ98oyn6S6smenGZnAwUn+TPpd2P9rOdffLH2/O9FFdUYQadmMfEuRyewRr2aeThbwKA+hUqgp8E20abYfsQgHFcCRiSmq9DnFoXD8ynF4zheL/FsKpmteZOLUAnNtT3kp8tfU6qa0wJxo6JcK8ljvKElvAmgsieMzpz1LUVt8CY+0XwuzyqamOPdTP3yLioBS5Wd9FhAcMDWLDwQmWppiYgNqqJdmc/wa6jn5M197ag06y5DGTZQ2epxbbx2L2noUkzBBQgj9+uW3BIwGccibhNtzYptEvoMHNBbGLGDMI9mFGofmLpEhS9g6Wy2f4Gv/j9c+TcbI+UkD/TtFSkR+gox6VMAD3KEW+Lxi61lBNBKc33yHTcIGf8SM22CLpob7w7W6G/cmg6nJbNhM6hgd1opFOh8MkbQRB73RYGjf7/D2gYwKnS5AsH+bqSbraPVFQJsfc3kQXtxK2L+nb2gkRIcSHlKkgKf0s1mamY2jjDt1UK+/NjLRk66Qqd5I/mLqPmabdf6gL4RI8R7A986A7iKxUXVUiD/ujjhdikDUjeEu80hopfeC7DfRTzD8tiRkebEs/9xs871IkYKSqIl25w3nZNhrJ9RQYDS3I6rXRu/nLcGa792xJyDIefdibns5WxVnpksGj/D1xwH5MLrv36Ajw6f+r6v0Fb1OZgtVSeAuSzQ0cBiX/F3m1rZSPJgF+mOgR/UpyMXavW437vXoFTVfHTF8J25itlCjxsVDUxeo0Kru9vY4T2gjYG1gQMqBkXw2r2bhQH3Ki7oTuEM2tQU9cx0BpFuZbRXUT/nrthiRpS1ZZyR/qjTCakqmq8KW1dHbi7FOhRqKKjYyZWV/rdVDLqGrAj/XobffURk6Ftm61tikpntbZV3pTYguDJmlryZDJ4KSfr6Xm4zRvotoj3/sXuNOitD2cV/WnQNymdlksn1zOppMNMONQ343dx19nZNe78sFZTJp21ZibBSbhnbTlO6Lpm1PFAaoP61ta2QQ2Ersd3mx60MbG3b6cqqBD1yv4C3/o9e+EiGCCI7gybDLBX0bU2gZIc1F/7HVEVqNobKIWByI870YmsFP7kxVYKz8gDHPlMZ+uBx+xP/Pd/b/1Urbny7S/HnlFj+9PWGgteUu2BvIAOS6K96yRQtA+t4yMdAzb/vOMtuMvQ5UG8rr+Cz3g0ASjKncgJB/2FV/z5S76VcgRuL2wXsd+E8+GZ2sFJG7SfN0Pu7orbvYv/uP6w/FzN7jMntxa69CucB7aC+RkoBDhMKcPK/vhw9cFNdbt0d2ruty4AaLu7xMK6QrMphlqeuQ6n7kMBBrLh47HCF3ONYYsCAkCkNjAZPP9+BjScBUSKS9ZG1NuA9FYC9z3l1+2Kl7R9+5w/y0wpzo33HYfjfELNog/AIp/UFS2is6dKoNokfnti2HsTdMRFIMt2w9bbJWeHOYJcGqR8Tf5QAecGvDJpFoEVm3FEL6RLJFxNCdMRGjGkdBff2Pmc0HRKUbs3cUP8KFWMQVV9eq36Pyyr6r6yhWiZIq5JTHUshrnvzV12MIPlHzpOXsA/m6bIFmGK2ko5IJ89sC5AZK98NHIqXMtzpvy8HstcmO8kcZRwAMQa4hREMkK0AoJYTg1+7/AUG2nI4KEkkc+/2CwLKyJYjwBWGxxJgaNUg7wzzr3hh7A2aQradFPtHFE8Jw3BnefLpsO88G/27/MfzW1f4L/Bj94hZ+2TYEt4+MdpSd29/SqavCwxSFaWYc8NvfDuHebTyGG1TqMG7kIEnhiDLe5htmU41MkjrZMOv2ET+wKjHeh8iE+1cFl+hpxSHOVg55cHVzbmLzgKgvFKil8pcj6p4lHVpe8z6wbGcyemSZxsd2o/UIxJFlJEz2frmRq22SF9QZ83jH8Do+DdYXeHU/j/pWEr0d68an5+/qouDQzPpiuFkOd2WsSeGGg3HHNhd6sdg2GCS3N132ag2jwwyt2GpRrWx3jxbfPg4o3UAxybOyKlYTV/IMJqaXJYaALRN0O0CbggasUStB5N14/fzze2iYEHjYagihR0VpuwXAOG0rjrdjo8ifNy8yvRh3euPTv7xXE9JhJDZqetqnpgbFZnSyM95bae9STfED5h5X+PPsvHVDa2OwuX8nC3p31UodHN0sV9KnfyfJIVngSzzhm1rxY496uVoye+lAGMJBhNu0xKjjbW+W7SNosnlkTLaPeN0zb4SY4o6RzTicb7glcH/grJ95s3fPvNdUCJJErZ3M6CnpkqG7PYITPehFqzNY74kgCN3YpLeq5nmR/hue85DOMg23e1ubyWYvJdyOiCFUJUGPxDkKjaqDzd49CaKSIMKkhDXM2hQNdmPN+k+EtgCLSthUucldFJo6sLNeO7TTdTcHETX42qFfBTIkm8auXougV3eJgTWZbBetcYkCZgpvR3tFd/taJ9rU31j9D8XjeO8NCmVuZHN0cmVhbQplbmRvYmoKMTIgMCBvYmoKPDwKL0ZpbHRlciAvRmxhdGVEZWNvZGUKL0xlbmd0aCAyODk3Cj4+CnN0cmVhbQ0KeJzFWVtv47gVfs+v4FsdINbwJkpKFwWcxJnx7sRJE0/6UBcLxmZs7dhSVpIzm/76fqR8ERXbO11sUQeILzw8/M79HIoSir/7jyfUfShmJxejkw/XnDBKRs8nzP3KSMx4IGRCoiQKmGJktAQRI4ml6ZBTMvrlpD86+fVEyEDy0G0SUcAVkTLgcUSiUAVKkQm2DZaUXOUnf7cHbdhzlgRKKhJFcSBiuWHPlOP/yRS5O2JLDm40kU3yLg1oSEaTDRpqP2/pFQ1CyZv0nZu8yi/z4sVjLAQYR3GLcXiQsZBY5R7uzudqGnhMpUqCiJEoFgEXyVY25mS7XJVVvjTFX0pvT8ixJ/Y2HRMwFDyIQdYg71zmL28eT6Z4EIqQRAo2gZAOCCexw6GSau5TQyRGRZP6GAIW00DwqEne+Sm48VkmErpkTRpolx1kmaggijy8nYcqz8yZ7wzwneT7gXLOA9YCemUW87T7o05fVoXPG0RRkvi82RE/iwLKPSidT+ls/k2/tTAnwMySlib4QTejwCx9vldzXazmptAtBwZj38bHAAsJxqGHo9P1GSKAY/7d2hUSGpC+dhnnjFJfASIKgyRsK+AIX+uNcUuzunjTmW75eBjEyuabMIBPWDIRVXMCVyS175CmscnGOuTjqpjpPCNdAriUsjOylz3H8QnUK0OEJ3f87xZ5RYZ5IM7Ig5lUedFl9IwMssrMCl2ZKT5OEeRFqhekX1b4CYSDq8svn3EYDkmn33TR5TKRFCy+VJUu9Ne5zqatk6Eem0WQoUIhdydneYBczS3eRb4g407/txedlWmejU/t0Ytge+qjnuZTcCcf8+kcb1vhR3qx+qq7P1kO+GbmZbrw3YBzhfwP/XNk9Vit9e/Ir9KyqgJyp7PJfKnnemGV+QuOqVoCJIEEfhbDMOtgvgNyBnWJM0ZjvCfkfjC4vG1qrFcYfUbu5ro03cFgbT3Stt7QmGUBY52RVvhGgbTeQGOEsTvzXv+iywrq9cExESjkTYW4tIXCoXsLhvk58+kQLxT2b9KdNeHe6eLrGbnRU4B50QuzhEEe08VCzwzM8aCr+Zt+NdMVfr6BifUCv17O06rK8wK/WV0W6aQan56RXuaM5AsUod5EFieyRbL2gkJPTeknbw6cUcKIUnEQ70oOr8v19nV9e38D07Z0JpBrFFEhdKbUpkpEbus/W6QIsoS3SeuC8mAMKVYLUxKkg3GHjU/Hndn49F8+B8FcvVIS+mS1V9zf9q66/7i9H30aDPsPD+Syfz8aXA8ue6N+K4cyGFdgL3QRua3XUGKrNsBdUWkVzqGcr+vi8mWRwlsNqXLSX6alDRYCayCK09IgT1jLFFO/IkfCZUrFGYpSrflxZ5STJ0PAYYU4f3oj1dzA+NnqWU+qVWEKAkCD5UteVPXnezODhU0B6l5Z5pNUV/bsNCMTODjJn0m/C/t/Lef6m6Xvdye6qM4IIi2bkW8pMpk94tXM08kCHuUhVAo1Bb6JVs32JBbhoAI4MjFFlT6nOBSOXzkOz/likX9LwXTNi0ycWmCu7SkvRf6aWt2UFpgTDT1TQR7rHSXpTQCNJXF85rRnKWqLL+GR9mthVtnUFOd+6odvURFQqvyszwKCA6Zm8YHARGiJJjaghnppNsevoZ6TP/O1p9aguwxp3ERpoydu9sOc2noUkzBBQgj9+uW3BIwGccibhNtzYptEvoMHNBbGLGDMI9mFGofmLpEhS9g6Wy2f4Gv/j9c+TcbI+UkD/TtFSkR+gox6VMAD3KEW+Lxi63lBNBKc34CHTcIGf8SM22CLpob7w7W6G/cmg6nJbNhM6hgd1opFOh8MkbQRB73RYGjf7/D2gYwKnS5AsH+bqSbraPVFYGhXuDwIL24l7N/TNzQSokMJDylSwFP62SzNzMZRxp06qNdfG5noSVfIVG8kfzF1H7PNOn/QF0KkeA/ge2dAd5HYqDoqxB93R5wuRSDqxnCXeSS00ntB9pvoJxh+WxKyvFiWf262+V6kSEFJ1ES784ZzMuy1E6qd/4QdU702ej9vCdZ87449AUHOuxdz28vZqjgzXTJ4hK8/DsiH0X3/Bh0ZPvV/XaWv6HUyW6hKAndZoqGBw7jk7zK3tpXiwSzQHwM9qk9BLtbudbtxr0evqPnqiOE7cROzhRo1Lh+aukCFVnW3t8d5QhsBawMDUg6M5LN5NQsH6lNe1J3AHbKpLeiZ6wgg3cpsq6B+yl+3xYgsbck6I/lTpRFWUzJdFbasjt5ejHUq1FBUsZEpK/trrR5yCV0V+LkOvf2OytCxyNbVxiY13dsq60pvQnRhyCx9NRk6EZT0873cZIz2XUR7/GP3GndShLaP+7LuHJDLzCaT7ZvT0WSiGW4c8ru56+jrnPR6Xy4ok0nbthJjo9g0tJumdF80bXuiMED9aW1bI4PAVmK/y4tdH9rYsNOXUw184HoFb/kfvfaVCBFEcARPhl0u6NuYQssIaS76j62O0GoMlUXE4kCc78XQDH5yZ6oCY+UHjHmmNPbD5fAj/n++s/+vVtr+dJHmzyu3+OntCQOtLXfB3kAGINdd8ZYtWgDS95aJgZ5523eW2WbsdaDaUF7HZ7kfBJJgTOUGhPzDrvp7ptxNvwIxErcP3uvAf/LJ6GSliNxNmqfzcedp6y727/7j+kMxs3e5zF7e2utQLvAe2kukJOAQoTAnz+vb4ta18U5Y1Tyyc12XAzdY3OVlWiFdkcEsS12HVPcjh4FYc/HY4Qi5w7HGgAUhURgaC5h8vgcfSwKmQiLRfUWtCfehCOxlzrvLDzt17+g7d5ifVpgT/TsO2++GmEUbhF8gpT9ISntFh061QfTo3LblMPaGiUiK4Zatp03WCm8OsyRY9Yj4uxzAA25t2CQSLSLrlkJIn0i2iBi6MyZiVOMoqB8BYGbzAVHpxuwdxQ9wIRZxxdW16veovLLv6jqKVaKkCjnlsRTymid/8/UYgk/UPGk5+0C+LlugGUYr6ahkwvy2ALmB0v3wkUgp863O23Iwe22yo/xBxhEAQ5BrCNEQyQoQSgkh+LX7f0CQLaejgkQSx36/ILCsbAkifEFYLDGmRg3SzjDPujfG3oAZZOtpkU908YQwHHeGN58u286zwb/bfwy/dbX/Aj9Gv7iFX7YNwe1jox1l5/a3dOqq8DBFYZoZB/z2t0O4dxuP4QaVOowbOUhSOKKMt/mG2VQjk6RONsy6fcQPrEqM9yEy4f5VwSV6WnGIs5VDHlzdnJvYPCDqCwVqqfzliAbRkeU17wPLdiajR5ZpfGw3Wo9AHFlGwmTvlxu52iZ5QZ0xj3cMr+PTYH2BV/fz4w66bb0d68an5+/qouDQzPpieNyZvMt3yqNww8G4Y5sLvVhsGwyS25sue7WG0WGGVmy1qFa2u0eLbx8HlG6gmORZWRWriSt5BhPTyxJDwJYJuh2gTUED1qiVIPJuvH7++T00TAg8bDWE0KOitN0CYJy2FcfbsVHkz5sXmV6MO73x6V/fqwnpMBIbNU33qalBsRmd7Iz3Vtq7VPt0k7y4wp9n560bWhuDzf07WdC7q1bq4OhmuZI+/TtJDskCX+IJ39SKH3rUy9WS2UsHwtDzsF19qB+Du5tl+xiabB4bk+1jXvfcGyGmuGNkMw7nG27IvxSVpH7uzd49915TIe9HbO1kRk9Jlwzd7RGc6EEvWp3Beo+q76Nrm/RW1Twv0n/Dcx7SWabhdm9rM9nsBVp7SsQQqpKgR+IchUbVwWbvngRRNJAqsWuYtSka7MYaQ4aQEbOLSIJBIje5iyJ1HdhZrx3a6bqbg4jqvVEi6osKFUjp+LtFa0CigIvCo9FCYQTYLLW42vTeWG2gjWuuu7X/ABIffQ4NCmVuZHN0cmVhbQplbmRvYmoKMjEgMCBvYmoKPDwKL1R5cGUgL1hPYmplY3QKL1N1YnR5cGUgL0ltYWdlCi9GaWx0ZXIgL0ZsYXRlRGVjb2RlCi9XaWR0aCA4NQovSGVpZ2h0IDkyCi9CaXRzUGVyQ29tcG9uZW50IDgKL0NvbG9yU3BhY2UgL0RldmljZVJHQgovTGVuZ3RoIDM5MDMKPj4Kc3RyZWFtDQp4nM1cy63sOg5UKB2KQ+lQFIoXg4nD64nhLRzC29+Fx5ZEqlgs+ZwZYIAxGge+3bYsssjiR/K9ruv467j+/H214znvx5+/x3n76TfXPH/tGj6nL+3vP/+lbvSR6Yk0kzxDnBXeq8akX+nER6YTfwo+DmX85fX5uVp7diJGW30PF9Bl/s3Pk1GyZ7WzPtv5g6mfSF1dwhLwJ7pxGkl8aJhVVkIWLR3SqqdKpXISNP0kyJi/txNWDgiLSpgiZJRfACXlSJuMU6WRtbMQ0Mpb5/fKZxHBoYH2Qfff93/cH7Jn6eMS0zeKyLad0Ee1iGGjpNMSXoCznxxxoTpAf6+1lPL91jm/iL5wmYuh+RUt4OFziIP3b9hE6cp8Mekhuwn9vabNdPHvY/tstxn4ZYEKJBEpdwhI2YPIAAK3JGOg26UZ5OCFhoE6XBEgoe+Ha0CIQ66XNEz2Ri4fDCChj4/LBMWxHn6VupXCuoqi7x8lHtt3E0qTSGW8UK6ohyB7HIE5Kn1JsgevlLQj9dAOn1u/hdB3Rzj2ihfT/EmTq2CNEPjdDjoZWH5cjqozYCm/yGoJiKj04Lb2LP5whFrzg1iraapBBBdTAXFlm09OxPp30TIDUxSAW4grcD4SfXCE6rakpchKJhGICe1i7fgYoFfPin9vK739l7OjNDHCzufziL8tZLcfuhkEHVLipGjht15MdJ0HWVlCO7lD9vd21VrPPaUlZBtxwH7yjr6TYR9PJ5lKAy8GTx5ByYxEP385I2+t+x2ybw18t3Ov51kJ3wwHCvLi+1P8z0ayiDQg68QuFugnZC8ZIKKG5Ti3+Mct+/0p7e/N2G0o4jpRO3Txf4P+ZwsgZuiTJYhkjA7pznmE/M/4zYN+F/xT2qebQbIoVCno4bfoK1ddShp/YtQWTuSXMZkrF3B724f45ZhK2PbvTQUVzVJmyP+R77MDJjtf+vuaxnWAwNQFlZNNxYz//AzZz89Qxf59+FBapt9+j/8b9G8FBGSlCAszztDzOD/5ERMC5Xjfh/oa9OUstx66GTQbeBxhaMDTM5rtG/pbQJ8dOVIo2fOypYY6yRc79LKnt0K/mf1ZpgG4DTxKKM0RUjX6e9//ovgr24YLdJ8Bj0VB5GohhcxraExk/kfw4hw4lNA1070ATcip7z3raxbwlIEkJiKlpk31ZuDtH00l8gDqNnc8hvhlIH5CCLhK6Ro4zQVybH1H/86pjh1EIExRkznjzeYRDYA0k8ulZeYMHH5794C+mODFLKE8GpjoRz33Eb4L9Hv3g4xzYp2lo5CU6mudMeKsVHAXioo8MJi/GfkjbGe/qY3mF4Z+njOh3639Kfn3g1gin1OyF1pADh/KGwdBAkSgdesszyFSXzf1DncX/PRkgCKgO0L0/Rvxx+CtzsWH5nyebDV3ZlYX0ExeWihZUTm7luifM/aVIH4KNB39LviNvHs6aptajlTrafRX4iTFkv0LVVxsHijC8P0y0T8tCey50K6Y3+OOo+/NXq8Xrgj6EsoMyvVfoa/ad8tiOQa+wfAutTHASIEAfZp5R3+ENqlt0EOgPpJ9UREIzaza8vD0+Th01WgP48ru+1N2Y34oBDr6gsral0uYZNKidKjLAfqVDrpYEn78kqkV0D/A92e49yzIjP83POP/xCqVA1+aufhyLReOo6d0TRtY8skVfH9m+83+uyp64Ju+/2fCxLHGBqfguyrKaLSfBScDWDdJQmpHGn7xfchzOgH6lyeiv+gbX5H0fHp3LLjpkSrQ3DFelsOqSyNafK4osEac7SpPdt+/JXXZLRRa2hMDX54bDe76GTnhVnA+pAEB4sqtFPSrqLrM+RX6xnUGN0b/AtS3Yuw0/n0ykoE7Jn4qJXI8yesSsq/Q/3EFLTVCOdGCp7jvL9EvGxa8q+eiNu44uEH7u6cEWfNBwFfC515fUhHrKlrIC2Sy4gP0Q9wXxBVjOiZCWAn4lMhPQ0mrEj/O/1H8OBO+V02PJx/Rt1pv6/bvHnFWBV9S6QP6Z2PZqduTWT1lpAwfoU8mQQxsv4o2qQo30fcz+k0nWPAu6OgGXcrey8BLsT0lgXrCst2HMiYUCGjB/LhOmuL+9AJzf0Y/Puv+3N4tBc/oz+dGExUGsKb9AVyK77rU/RH94sscU/azWOZTQsGbH7GtFvkQ/WzbFxsqGsYbMV7R/tckfEXmxwkw9UGLG7x+JL2c9UUIfmz1O/qanTL6CjIif9EWoHZZ6ofLLyfzg9TT93s1BCUP3o4ucMvYkRbifza8ktxnOe2EVMA063OhxrD6k7VqvT60gbNgydOM/4qmSw7YjhUD9DU+XcbS9OLcRHb0gr5PLIcYchb4dPRnwjPRh1BI6EdV4Pcy9o01vj/J9twCV5bwjj7+M5u3IhNWNVIfWD4kfpDzr/rwScNkBr7CS/k58UlIgWj+mfcIDhU7ZKeUy5OwzPEIjqnvDHwgI0fbSAvDDGILlO05nWR3lpbAIkQo8wjkrSFT6uJ/t77AfVqef36g0VFiry8ixTwTcXFHEFvdkjZYRkV0+NPMkZRhBNlf2KDt7Xk04FFv4F5szXcyv882dx0z+v59d4SAGk1sYVekXo7mdrv2DtQnjK/Jv4IGPP9xx1fosw0glPSs1vFAc6XYx21hqRmUboWsfXILQhMg3HXeM+wr3XOFF1qdbZWH+gmr7hyXJ9I41XqZhiwtg4bbk/JzmSyrHlG69o0uH0wDtin+BQYmfSpJF/hBlm9RM1T8ZtT4PEpBzB/QUZ4lHeF8qMB3+9h+J7nCm3kminkRn8uu7EqZq9CAYNFoK2RdpaAENAzKhR4N+G438P1cOITB408ZawF6alr6UJm1xLEyvyj70kLirMhHzqGBskOrMyg8ahLHp6FkWpsF1FUPDQLSiSovGyT9Gm2J07B+sW3vvM1g73xYp+/PaUt7S1oVCCqMZLtviX7+NfmOlJdvT7cIF6u1oz/YLM6QvFs03mOMEDUv6QTOKYUQGlD65GqIgtR6vQ8NzAfxvb6sOjsEcBQlU75EtirTGJEGw/j8XGTdlHppGVf0ta5l8j9zlF/GL3LYxAykuiBIfFBOkESIVATrd2nGWxD1ypGzllakJ3KkfNmi6BNm/357drEFFu4ONCUhr7IonQYoPQQ01S0/BgKJPrMK/posbUU7IjmMWOBsSdVshy/td3xcruPkTgxFSsQzotBAd5bhgP7arHKiKB+RHXPeQuqlkKoybf4m6pm5gsaRHp2nlwb/0YaJz0N6RhDYPxnWdIEAna6xkx8u+0X6LSsdqQQeLR5HXLUnT1zFUIGLZAmcbd52TsMmVYToQw/NqntV11JpOLJsUK8TCRyfp/p+RONhj1ZZHFsy+RHkHsJK0bCziuwb4U0RZdENeKl6TG99SniekVomAHm2sZLyYWky+a4LmRzkQpXmFCJDKeq1bI3ZE9PFb/U+3DJfvXlxHDTyXC6RZqJH4EezN0yP2g5heuSnq09Uu0iY4ZqnT9Uq9KdO35/X8bD6wKHilYcO3Nbx6L2vp/nzfV7taSNXFJN1AsL2UvEZof19iqadFTsmMy4bb44c7R0if5DAJWHqzZm9NaUPbE1ErXoHY1zp4swp9QrXtrTNbmd5HvF929rtk+nj+6rZ3v554hvNsLiwl/mU2lYW2r11PsgGl27eW5S9Gz86VLT/FqTbP5tt4mrd+x04ocsO3V3SwDmV0N73vCYd9b/P7bBHyLcH7PCsKXux7TT+FDs5TWlHrcHO4zHT+289cNpxHw6a5W6CnKUjAlPaq+m/+F7uZ+bfMhZBCmyAQWhMvXt8JWq+Fdhx2atf1lH2lbUDumrVF9dKO0djQ6aaOm/o+4Pi7mtKTnbfutwlsik5cOd3zGH/hl9Pf+PDxKHO/63zNlt6I2br7u9vBY4HdQg+Q8CzDn8/a3Uoz+6h3/gqQYR+hG+7ZW8DntSXg0kOGRs60/dhh8MwQpB90kJr/Z2Alz/ihqDJiP5ejm+kyn7ZB2y+SUdsf56Vtljv/ZXSaP/IbA8j5RWZ9Gl2Mpdv7hm68e/T2YtbRa6A3Di7ZfrtQBrFQQ/U7QHFrmn6Lye8M+5XPvP8mAs4bf5AtrAbuZtTeyEdPs20mph9CW83MX3ytrhTTn+ZfQayw70MDTuKP3/iENnn+dgPrp1ZhCLbfvRcnQYb/yT7d2u5J9aMv5Otb8iZAa4HBYtftm9hKv8U2xrNZz8tcH96dN7MzGwByEy3B7u5F8jfgEZbNSsN2rtiUHNvGlsOLP5mpkX0zXRP47TpCyG+lL52f5kBnz1H2muYlTPAUFrZ8aeIfhcTNka2n8zyFaamOls3PP46kMnHX+eiNuwOm0NwWKc+WJcHdBqJ2ePyO0oDo041YzuHSTeN5zNHsLBoMbHN6lFgBGtfio+7xAvmJ5TQGvp+cUCf1laG7QF37S0/2W1zwjif8NmmhU5xsLvDBe/gtlXvkf2a/Y8EtYczNP7pF8Dns3yzCHVOaCqZscs4JbLPG/qfeoBWT0ubB+ONv7UTr4/p1G2xOBCX0x0S4CVrq7k3bHwYfacpz0/co1erz9+ZFu6oKDgA/S3oahX4TncoN37LxKZLNvNYBRrQA37m20AFfJ8Mu2cORkFdA6jG0LP9zsk8V8ISG5809MGn7OLkeiPuGytG8TePC4G6oXTquY0VaOOD3tftZ/+wVU/j3yuEmIgUqDdusA/z1HD0cFzCmLIpAVoN6QQkJPa3Vkr83CCPAqUlkg+hr/q6I/TPNwRn5nlZpdwxmvvKrMKSSw8d09M9hdDHfNJyzsYPMZtqlYgl20aA360vbg7SK0ZZ6OBMfcBpqg3+NBkmssMH54PqYCGs+3qlnNGfZgnbUfYeUJLlD5iAoI5PyKW7Gi13dQfp5d7c6H5aQYS9Agx8ezRpsV5ZsTqYXITnxniBx3i5ahLFLHn2j2hiTIi7UO3ir1Ecerd1eLzy3WBiz5ejRtuHgY1CcuyJqgfmqImm5oOql8YbK6GMqDSZIR85THw8HG+7rcVnTxnX2CQP86lJzj2HsU5XNQfcLaCzbtux1xpGriKbpZk4xe2Tc7aZdcD/oOV64xU3Ozy+X7AW763s3szx5sDzOeuM6XZQcTdKpGp/d+j1EVfbbhBODLLU0Rgm19XWT5iFvyJtaszKfj7MLXTs4Yk0f92BT8FoKdF6AvwlfKPXK/FK+aLf/9shHfN/P9S/AfuNJqQNCmVuZHN0cmVhbQplbmRvYmoKMjIgMCBvYmoKPDwKL1R5cGUgL1hPYmplY3QKL1N1YnR5cGUgL0ltYWdlCi9GaWx0ZXIgL0ZsYXRlRGVjb2RlCi9XaWR0aCAxMDcKL0hlaWdodCA5MQovQml0c1BlckNvbXBvbmVudCA4Ci9Db2xvclNwYWNlIC9EZXZpY2VSR0IKL0xlbmd0aCAxMDQ4OAo+PgpzdHJlYW0NCnicnV0JnBXFmR9NjNnVNWs0JqLxiNeqeIEgzDADA8MAAwz3jQqeK1HjHTWYYAQVMLq6iopGDpFoEhOPiPeBxnON8Yp4JkZRiUk0CvPe666jt+q7+ut+g/nt9u859uvXXV31r+/+viqyjA7vvbXWxyPzLnMuiyf6E6+Ew/nCEb/i4w4OX/q5u4v/9EjTNLSJD2Lj+oSadNil+HGOPthzZzMYSua457oP3A40LkNTHz12aM1Ts/hEjkb8i0doP6BnjIETZ8P/bWzcWWds7LDnZ8NpuCveY8M9Dh9ElMKoHR8yUgMH3iN3bu6wcOBTSZKEFsKj8l7ocJhlnyQmTUNvw3mWwSisydLEh78eoAMAYw/h/vA3wz57hQD0P3YxXHTwMTBqvB+v4NfwLmto1I5vhp9sRIkBlBmHgRgBAQcVL9vYTyfTZGWujeUjNKLPS3gqIi9/1dBpMGGk9MEOmDR8fPwYuo50YqhvTngkNIUtQ0+wq7EF6jycWyf9tdhPuN9rRgNCQbgLB3TVCoBCIUKQ+oCWFYA4iSZ2u9QsgiBN6eOLAcRnAxnzJNo0zr0T9gx4BBq3qZq7QHipC2DS5BogP8ZBToRVEX9CzyLmVsaOndT8orGt/4pzXQ9gt5wFMxLug4Gk1FsE06gD0YOBWySAcKVWqwV+FAZXcswpCvfYjXAnDoFJMU4cAhiHHGkPOgB0GJpMk/ixgklKkiU8jkOzKGvCr4oIDSAZHtTAYB9s3VGSMHiwuLPqLfltAkgYNd4Zh2wj1ziSM6EPUQpBH0pQx0O0gLxLuCngKXDhjCPVCQvjbcgjNk5SfGmEKwFqNBGH8EucEOgJwpgkNq2hEKMDO8/DgafSKDOtISKEdoxmB6EuuaJxExoTasGB4Ci0DK8/4g3A8QbIIPQzqTmQ3p51Y2H6kAix80hUmrWle/iIvF1kIHExDCVSF9IMii9D4i5CS1Ixqo+gbSI1pgaHL1NP4yIAvf8/AmiLMkdQksbrKVDIr3Rn5CaiBF+rGXjKA2cVqB0pCilQRCI+rwdVolu5XieCiD2J+JkagQ09EB6wcGBtm9WqSa0SxUV4rFqtWiUGEXAi2s0DWOKjegosQS2CQpMfw+7EXop2DQi20NVoPMBDn2/sCn/TxJYUWbgPhyCAIJgin2Va9cRpAOU2pGsW/oGjPTIgCr14MfGoUCyQ3yd//2zjxkrsMMxIgXhspN4oBBg6Z5CYEcBcGmuqwwmUiRbJI9QoQ7MsduL9ASLUs2hlsaHlQ8+rNmAT7jzjtPO2bPjX5557GTAU7RYa9ClToHClZY1cYgdTd8gsF7U2POusUAvaWeEb61OPihjQ9kgCJUD0ETqIFki8x5ByQdsmaMkMv3rS8t6i4QQf46gzrCac0sJlAEHriclnoKm0YmvVeOetq2+fOG7GwJbhzzz7avga5CHwBZpneePCEZsDsMTLvu5wZXNUzj3zoEemYNLy1tnSi0qH5hciYJeJoDBGuDtDq8mwBI42NtPqZgFk9o0t5AwC/axFhWhSl9R8tcuMHzu1s3PK9BnHr/vDm9hItWpAmHcDoDBsCcASVlrg1KNXD6BokPxjcwrc3JErKTDUPds2GbuE4IIRgGQ3GqJG7KaegjILW4Q5PlJLRHlF6WHC10Bp1lcr8ebevfpdccWSw3o3dYwYC8YJ3QyeTsFxK1GgwFKiQIQdLcaiGPSimnMAg2PFLOzE/029KEO/eRbW8gFlFCimnOOMIQzjFbFCyX3IecEVzW+W5NHvIyhMpgAMFGhMzaL3FI5hQ0f9138tCSc9vrX7Lat+HhsJ/ikDWFIK2k/UMsSy3lEdKDCyPIW/yvU0MUFugB9EQ46dDARjSMSJELasLvVcqOvs5lhQiNG/9uQgpNH8DoQRRUSKXo8tW0fdABi7jKaCTC5ySpSNSdCw4RNBuHjBohNOPCWc3LziZy3NQyJE1jOAuS1UEnH1AHqw2awyAuulojYOeeodiAv2iQy6IeTKacrHQ/wg8ZLYxhY/MRBbVOVoIAXTNYBZraQxhmDY9zFOWEP61j2A0bz3jkka3cao+KrBKwtUGEF4fO2T/fsPxMeHtY+ee/48QKYbAEsIaABLvKzJo1sWVsCya2YKrrF1uW++OQClHWg5B9BFmeBrVYMRgkAz0RwD98ECeWPURE+QUKB1QgCRjNFdwr6RGRM52nsaSPRBgi3dq9cRr7/5Tnj8vnsfGjVyLAOYQyFIIuVrAC07y91ag1pKK4GvVU9mGTe08ZBTcPpKFKilvVO+KlKgBflmwCWsJQTI+vUfgoUWJa0nBnfYhRJtEwWmKqxhC6wEj/BgHZqjvlqNBmRTU8tVVy3BFoYO7Xj4oSdAOmeVLhMt3rpDE4b4d065ltI3DSBalahfSqSr29SNI596NjW9ikw6l9sh0QwO4jl80jiuOCiglr59mrbbdodjZp8UlWM1Bfrx0qxGRljYWfSy0YDJJa1n2zu4FyABPEaQMJB4+mlnzZ59HLbws9W/nDB+WvRQPquiftQWcq49FSyaukSv6cMqayRTISN5dnMACtfrqdFSl9oJdJNkPokAZmC9hGPRwivGjZ34w7kLBra0P/3UCz56iBZ8/2hilsYiAG7aVOvaVKPors39estxUbAuLMlYiGeG65deuripsSUSHRDynnvs+/sXol1d6Uoxil6aLGFbVByKwl2Js+qpUW62xfBOtwCiVDdFd15ToADoa5mtOFfLMg4U33jDspkzZj30wJOzZ82ZOSOShyV/N4uaRfVNA5hEqyDFILlzuRyT+YqvZuM/NBjuD0+tXLFqZEfniuWrsJE5J33v17/6DdJzreKK2iBXW1qUZSrNga+TMI4AKAM3uSuXm/0lAJ0KrZeUVImF8V2B9tIum3a54Kh2dQVazJ7/n5eaB7QuvOTq2Ud/d/LEo1EonXH6ectuWp2p8Ig0zoY0W/JpToGa30FiRCEpmZfQ7AfrPxo5svO7c05H0N55+91DD+mDPwWHBUP9muZFHMlgNXN5ZZpqwpMTo2IRmqqFr+tJV1NL6bYoV4OsSbyteVN1abD3UhfslvD2eT9aMOuoOad/7/zwmT51dkPDVg0NDV/58rbrXntDTAgtW5AH5WMNCRmZZR6jxZC+48RNOEaPGhuMwEqYO2hp3NjJ1117E+KJYxRWFV1cGqYGEEeq36snUZOZ9L8emdJfzWuaVkk2RgCdTXxStRDbzF5+ad3pp53TPKDtoAN79+7Vv6Fhi2/suPPatU+KEpepxHMBUNxJTF+6OglM7idZC5HGwoPXLlk6etT4pdcvw3ZuvGHlxAnTsEHMgYlC9MoAKH39AgCltyKQZSCasEszUjr0gwImnthqGFIMNOEx9wfzeuy827bbbH/B3AtXrLhl0cLL7r//AZZyiZYYQhiihRURen4t4iwmIvEvWpgYW/vk758Obm0/cuZsBO3dP713RN+ml158FShQQo5lNIqcZRULC4BOcmFI+qhhEHj+5MJTCFKeKn34pdHRs8r9yQA6l2Zzz5t38MGHNzR8aWjbyHWvvZWpI/J7tKG6Yjcc5uzw8eg4liY09gFiL46yq5BxgA85dzZLgs8LGAbNjrojcHEgyFo1zuzwYaOvXXJjlmGiFvKnFCTxGOqU5DUEQDwEuoOB4Dm04lFKYPSYQmTwOgzIe7gT0ri5sSrnwZ+FvAlnb8G3BdEdUw/g5sMVEzpPY79w3vxde+zx5S99dZceeyy9/ia8yJlTIBWQZ44je0nNURASmtKszQekXCk6lPFLM6Q68osx3gWc8etf3RW4+IrLr8ambrv19hnTZ0EfKIcY/6pQhgffAUUBOhQYgvMcwHSU+MiVvkRdMi9XKC3Lso6IM00tJZ44B2dwXqxOJwVwYtfvXXP/PnsfuPO3dtt7rwMWL7o8zDgyY8CWvVdqR0JnMCIePpjEIhm0gjPo/SUU9bXUEyKnQHjRMaTsUrT6+hzeOHzYKHz7Rx/+pbH/oMDL0uEygKiqWJZiO9g9JDPDwQGJEkgmOgMXGAGJ+EVHDPMylPk1SC2G3FtJneCkY9S0a1Mliwbz5Tt9o8eee+x3yslnBBMOzZVwW7CH2SODtwuAFnjKUqweCSxNWIloNwGYNzUuAEUjggwsc1DsrSWXJLreoPfnD24d/vRTz2FrIzvGrlgeraZ/DqAlL5LTVY4AtLlek0ABUqB1GTGC9UJphvg9jjEHMLQc0fNB5iQ1Tz2xqOyW9Tzw0N69+v3tr58idIEMcKSxigMmFLmja1NiFB16h0F+AAREEw5Zp1AdUh1wLk4fkGKGfpzlaYVEGLkkL7/02sCWoaef9n1s7aorrz3u2JNQkiC/YEINTCGDzGi4h1RgAJiEWQNDlEQQ/ASQQmTYco6GgZKovqvVUsyx1sCfhU6iMA8NOoA3zjVeDMfAlrYgq/FchbUj2pjiwZgMuAwWxXWq5ihQjk0pbk8yky2WSIES6c2TDmT7SYgbBazjkpUsGoTjD9j/kOgPZtnr695qaW5DMeiYXAnAOE0wieB3R7rivBUQDOYgvAhAnmtPWQlDKaRo9FYxsBOzmWxp0HgC70RJnpKsKx1XX7V033173n/fwyKo5RPQQzLD6cNptamqCJK6ILgtKBQB0OZetrMci9bEgAoRayogzOgshw3D8egjTwwZPPzk756GDQ5t60C3zkDZAIbF0CCJWizObDD7DfaQsaIkDuosDFKh7EV1hrOJatEkFDZHO+LEE05ec8+D4eTtt96tdMVJTA1FPJYvW9nU2Lz7bvvtv9+hYzonT5ty9L9tu+NRR0Ynt1oJvYmgyUf0BRoDIlui0xxdlTyJgIFWRYFoJkntltY7garjs1ZUDysXEPsuqabY1UmTpw9obq1W4qScefp5F867GKiCRApUuYBFZ5gNU0dCjDOnhuQPWho03aRNuB7MxPKD+GBgVUwRnvv9CzpGjAknf9nwSfC5dumx+6WXXJbFSFQcXseIzrFjJn7/7AumT501fFjnrrt8Z+aMYzOIeFSrYTYjz4ZOxgRBSgIqSWL0PpNUC0kDlCQuH35keQ6ostQVi4I1tWcJwAzrcu5GXR9s0QRUyXU/Xd7a3rH6Z78I5zffsHrsmMkbP09ANWN2wFNOEFUb2+RS8RXd5widQ/Er8kGHdo0h4o9zV6PyvCmTZ8w6mqJqCy+9/N+3+2ZDw9bPPfNS+Lr+/Q0DGofcvOLnwr9InyD2g21cI6POYHFgXjZpoNSB6c2DSxETMYFrTIppI3R1c0+EALQ5g4sqZ2p0KI5AElJtQDSEHBO8z9qHdzaD9Hv7tT82NbW++cY74U4oLfAqVpw5rpWCZF+UydiyGJ9GKWXHKhv1I7JVUBYAeCSkoBGW3XQz8FEczp/+tH7vvQ785k67hRueefp348dNu3bJTUIkGPNMEorPJBBnxsgQvgsxTDlbCp20AjvIPQtzh4xM1rhXAHrLAzQcJyejAl0o9AW8jBFI3SO/nHX2+cEIfH3dO7Uu0zZkBBozMZUcwTeYL+OoIwZ/CJOo7JTQIFSB/XFQaRoTZOgIoAeEx1tvvh1k7z2/uR9DQGhpB3j32H3fwAJ33rFmZMe4Z595IQIIRGs4Gkw+eOK5xixXGWB4eORH1Mjh/vff/3D5slXvv7chGgCWEkbiZXsq/PNigecFw4bi1SI/ScymUnJGtlNo56EHHhs5YuwFP7gonE+eNGPF8luAMKhiAb1jnGKnPBqwHxyZ6HCiLQTiEbJSLGqNe+6+r7HfwL33+o8Tjp8zc8bsp596Pgq9mkGqDue/uv2ur2y1zb77HBiMfMepbewtRt050EDCnHrFFkuMVUPaFF+3aOEVX9tuxyBgH33kt0gSJJ+5l+hbSfESmbhcECVeqtb4aLCR2caQhqN1YHv/IwaGkwvmXjTvRwtIPsRwOIYnTK52DREY+yMOZXKAcdPGyDI/v+2OAU2Dg6N988pb//FpFyTTHbT8422++rVvfn3nnXbYueeBh02fdvTyZXGmqqmt1chnD8err6w7+KBe11x9PfKvaG3kJvQEU6AZx5VvmF8ONwR7LNzTtTHK8HvXPLTD9t/a/z8Oue/eaPmEWahFXw9sLQZQ5E+uIzjuh2FqrGrLKyhMDmDK/OhATlz+k6sHDWxfcv3yu++6b9LEaSCuPXhknKFj0wWtIOUnxsdXr/oFdunVV97ccYceO35953326RlU5xF9m/H6KSeftd++Bx1+WL/fP/vipk+7rrji6mlTj2rsP/DzSmBxEq2YU5ASehtDB2SoID6OAaRyTaBbZDcUwpGFwTW+89drdt11ryNnHItyQ0q8YnZXA8g0iUasuKUQQPB5iVEqzEu1EOE8cUyrNcKwX7/W3ke0vPzia0E6wZT5tCbRRWJS4hSDlX7Ed+PHTW9pbscuLZj/k6bGwbVKZKG551/Uv9/A0IdADIMGDttv30M2rP8Yb3vskcfHjZ0ybtyUefMvCV+7YhLNoyxKk8gS1UoCGifvvAbQ8AziLIuXhHJvzT0P9z6s/5577I8SPqAUKJNlIDrXUkiMYjDadVFvOvIUPNyGVTfsKuZEiA5dDdKm8e1hfuFFN964cvDQkVf/9w0tLUP/9rdPsOdRlSRpcNtB58YOi00V1RPM5AH7H/b8c69gl9qHdp5wwql4PmrkhCOPPG7+jxcPGTyisd+g3z4ene60C5KSPut3RPPxx89pHzE64GWi4xOHgFUE6ImABwk1G5ZXKBhaiSAsbJEGKCkZae/i+YsP6tl7px13veNXa8LXyqaEAlPsLEPPhYWJDLi2gSIAmWf0gGgD70NskPCn+1PBk1ybD9ZvaBnQOnPWf44ZN+POux/MikfoXTAKIBCRILYegkJr7npw9KgJDz2wNpx/9OHfA8ndeff9+Mhvn3h25vTZwVzp2fOQE44/CeRqoGpTBSdu7WO/7dPniL6H93/7j++CxEgRnGIIN/+o7JITy5YsUtZBTz/17JZbbrXbt/e8eeUqwMeh+WTBC7bokUHNDEsJZHwnJG1kNYGjcFasp63BzJKzkGtPFC+oazaB4B3TOXHakcfPOmbOAw8+Fr4++8zzixZevmD+pZdfduUHGz5JA49UbDRIwK0w0Ofbb7t7+PDON17/YzhfdtPK5gFtb7/zfnAKsJPBJjnu2JPah3agxA7opdUwix7TQGeecc7Xttv+/fUf+fhrKnkQx7mYUoQ/z5tw+BHDTWgJwEDsxQsWXnrpooxtPxR9RkKyYIFIroA9EVUrknJAlc0hckgdSQy8E4afy+dYPg1c/PjaJ1sGd0yaMuv8uRd95zsHBANg++13GjSwrcfO377wwoXYqwB1yktmwrF0yU0jho1Z+9hT4fzss+a2DenIKFaQffrJ5337NC1duiyDDGygqRh1wcinIW/gbx9/EtdhYG2/KtGvzzEJjFDJpZwdHhFwk8QlDEWkgQfBao0fwy6qAEjxNwl5iaCrF30pKIUU7dtYb4kiOpxgnLwCCdaTTj5n4uSj+zUO3uZfv/742qflXahW9HvRhlx67U0jho955aXXw/lli68M5++t3wB6ILvrznvHjpm0csXPQJLbgGF0FiIFijaEZp1PjZd0quTpJNqpkcTIBgWpONKCoTD0K4P2wRIgDD2h+0C2Ckd6ZVDYiNjPVq/o4SBJ/hUFAmhh8GsEQNJTGRiWRx1z8tjx0we0DN240cBUZuBIZiDi/vLQg4+++srrcN0i0V59xXUjO8a//NK6LFYrPdLU2PrAQ2uxe/95/KnBUNn4eSV3z8Pg0FQgYQJBgMDaYK5L4rKUWNfZRspkcXbGsgVoeUEEUpolH81jBCNfcWa8VGggpzgt9wp30l+KyFE4i2oOQThkQoHBAEO6amkefNChjeMnHTmyc9LHH38aS3cqNgCYAO2deOKcwNRbbrHV/IsWCVkuveanEyfMfOLxZ7En7W2jTvneOeH6G6//aWjbyGDsYcsYJInxTKqoJEcpko3DCH/3+U2dOeXD4IjYbczD4BwdoiAGCi58C3aP7D1TqEwgRaMsauohlYDmuIkhhzIQAaxViYWDvPrylls/+OjTk6bOGj9x5smnnJ3F4JILnwCgjf+5pdfdeMD+BwcYhw8bs/6jj5ECx3ROfmLtM0ilJxx/8q677X3SSad3jp70jR13if6sB/s26iwLtXbke+YhFIyMqQoHSTRbLicoYmvFjMeEUQ6gF58Oc3AEoLOFemAntjrHWwqwY+gvpRpaWAfE8U+Km1mRkLTa1GVnnXnuttv8+62ro0MxbPi4CRNnHnxI3whgzVW6TFS+larnQPFZZ563xRZf3eM7+//m3ofvv+fhsWOm3LvmYeDr2LPvnXZOoNOtt9r2J5ddBfaJ5zgGLIVg7nA8luhROlqviXESqb7QelnD52XtKpqjsJyWFhDBAGGMaFjiklhc6Oq5UkjSmnkxqljOHB4h/DERLAkm0vjkw3osVPjB+T8MLvyC+YtjoyYb1jbqqCOPO7RP458//BgUujcbHRo8GP4FfXH5Tt/41le23vrUk8+dOmXWqpW/AE1BGK5fv/6DD9ZncQlANU/+xol0ipsoYUfJUJbzVIVOwRyITNYVOGEWTQogfWFxDbvvXCFCrwYZ60D3O3YXVcyKRQqnbwwbMzG3BdORcpSeTCMAMDSy5Jqlu/TYfeqUI5FaNn1aGd7eedGPF44cM/Hs834YLnZtSm0lyMmIXjBOAsunUOX1zNPP9ep1+ICm9ubGtqee/F24svHzFJfjpUBIYpl4Xh9k80yNxH7Zi+cTNPIl7iRmjAawfpG4LRYylexGqRpyqmIZZ1wiMBQNluXzrJVwWUmeomKzpwbVqr97/qVDD+kTnAVkwPDsqy++MbRt1JNP/E/7sNE9Dz580+eVatVVNwadm1MgGOdkCgwZNHKXHnuBkRNnJNhCIB8KRl0mqzh5ESIGWkXySPhaxDhKJ6nl0HUguvhHgBWxKUa4ML5X1doCKVOgJxsbKA3zmGI5RxuSvTyyA8HZBOVCqeHevfrtt2/Pt9/6czhHZ2T1Lb9oHzrq/fc+DL5k8GEvnHcJzFTwHbhoAVNsCTeVuDff/KOUT0Dcw+Y8y73l5LIXFgZLgGtITIEIca6Tasy7Y3WQJjldLyfX9RVNsdqetHWrNdGrTQ36ZQWspK4DfRzUF3AetKpJIchz7ZIbgqF78YLF2BRCuujSKwcNbEch0TJgSP9+g6pdaS0uFiO/j2Ji2GBKsUkQ3Uj5Me+s59qqWnEvsfdIw7wKUlWbe6ccqEiBxIAlt05jqI/wk0hdoVirVlJLC8TCEkvntC9MV4a5m0IYEO4MbAvL/SgAO3rUuD6H98fZ37QxRYUyZdqs2bNOxPZX3LiqY8S4VTdHBREoEF0/MLxjrB5DqQIpLfewxFbag3BctRiHxSYuOeYqz4Uc5CW/YzN2PcqFsiXRp+Wh3FxS3IKwBlBkhTgg4r7lJSt8BYv/Yd4j0Zx4wncHNLUG5wtlaTXSWKTAzvFTTz01WoA+yTZ92tXa3N6/sTXeU8sBxLglhJ7AgkpIZxl2KKxyXcUmIQ3pdCdzk8ayfejUBylQE3PJsDHFA5HRM+g2Y58LR4jQILmHOcSEMj6aArFuDXXH6+ve6hjRiXUIwU6GIreI6prfPNA6dOQvb78jdgPK3iZPmNn78KZrb1yBOjqKhSro2QRzfLHNlMvbqHgvK2tPJj9cjIeZZaoWRHMOTyxn2SQ+rLRP904KSkhNYBlFxgoXNSk6pUScsADEatCOEpNPqlMw3gISzINhFay4q6ZPO2r1LbeB9LMAYHz1UTOP7XV4/8S4ShCeUDz7yT82Dmwd2veIAXBnlkJyLaqAhEqvVciumwFqXhPK0SEXGKG1qlwTS3Hwr0agRIHC3bjOEa9rQ0Xzte6D0wuuuZSICwu5CAEcGanKszHW7TAZjYHH4487aVj7qBd+F8PIla4azvXtv7yrddDQq//7WpwaiN7ELl1y8WUDW4YsXngV6f2UajbIFOHD8JJtkfkSBOiW4+pZTMjVFHe0qAdQ1IF4Lq5o0pQEZglVoUCkNP1XSUWvq33ABnaUEY5xzknjx0155OHHga6Ir9uGjOgHlIYmDeam8fG2IcObB7Rxas+h+cGeexmQEgVqU1C4TIYsA9eiyXHkSuNWsuuMqguS+8PfWq322WefSVPSmtjPnvfNyDgak6ZemwRgRHmSTglWUzgIwaEijlO2fNktvXsdEZzfMZ0Tsakl11zf2L/l+ut+mtFas4yfii+9YemyQQOHYyU/xA+pIBDym2VPQebdqDrzkvbUOtQWK9hJvBcpRxvSuimRt0JXXi0x0BRe6gC9xar8Ly8wdFyExksjgw3sxNQPfhkS4YaP/nrsMSeedea5WcxFvv7tXfdsHjCEBB1pW4jzR5stsHm1T+8BA5qGgD1DOWJcM+6VFyDaVkATQirJJadMjnruk18FLi0HNHVlsntLcSl9ieX1ROgW0A1JpZIqX5EE+hdSALhkDMQglJeDERtglPTrB+s3HNSz1z57H/DO2+9m5dI7qhCLemfhVUMGdzxw/2MZ++BUfFtccaPFe8YVjFqGl8bVLYD6Zo12PTvLr16CDCqaLY1bZRVkvFVCxkXpsquJjpIhHQaGhbKKvLiidLz4+z8EX/hfvrrdkmuWgkIxDpw1jwWKgf0rNuZk0+ylF/8wevTE8eOmothEGQsVp3m+jPuJX/MgvBBAET1ey+ByCcCjzjUFhvqRVS3frNGTCdLToeWnCEz4S+symAILkY28MsFQjKtWiwBSDXOanXnGuZ2jJ5z7/Qt+ctmV8340f9SosQ0NX9rt23uuXg1r/8HLs7LDFa8LiHF4AD94KB0jxgQkswyKkLmgHVY3g01Idp1zHACE/e4cmXwWjT1HH0vrKbC4kb7CnVBvj/E9KJyLPnTGWWMs/SpTstYXOqsCkxI9CGNRq1IjbMbAnk5kOXuqTuf6n5iGq8V1ZGFEqAsOPaRvQ8MWDeoY1t7xh1djjuOzz+KGPDXcwYPjrjIjnBP5a0vzkDPPiDXVEDRgA14yqo6CaRJOp+QdV8hL5I1CxIYr6jkUb0mqe9rryeUfIzuZpJmYnVo9oQoWChROpwCj2rCRCZAAhBQbJUAlpI/5+hTKFYIBg6KyWqk99eSzd9+1Jvx97LEn3vvz+2QOJQaq7yzUV7AoSPNyelDKkQoDegcf1PuTv38GAFI02/EuN6S5ZB0EmwGy3WIOIAsciaM6rsHu6kqsVGIrAEVGwfUCgFal8zxbKawvAkGaVAVpkTeFhcXzNUKBHDLFsiVQJQ4/1UpSkoHAEQ4KzDzEowxUKasYHQOI9s9jjz45tK1j7g8uBC5OcQmGGJ+86CP3bdHj6wZAzv5zMJNWkiZRwdUcL2bBdf2Ol4o4eZfLlYIWgHgie1ix5s0NPMuFoESBtiD65CQB0aTWI3iqxYV13LAJj814J0aM/SYp+SmyPZ1jR0YCZUj548dNHj5sVLAqndTDmwIvp1wA7Gz+CpHMTLHeFmx+Cu+nvOiDPFPaWcJTmB1XGbhMq5KS6cKEYdSv1Ii1eeKSZKYuSFYMDmsiXO6Vs+REQY1hKJJCnBW1nDu2vM4LJICX/GNoDTPvNyxdPqZzwvJlsToXN4/Ka6hMngck9s+dvnz5kmUecT4fAiYjUpDeYkXQCRtpqArR+BRZp9WHUhxsovuc/q2lLQKsSqzL7OdxP4g1JbFq0UBEC4QAfCDTAhrTwSIOUrjQN8nFc9mw45ptgIj4umtTfPeE8VObB8QYFy7/wWS9sJjhOJVTyQUmQu849JfHkQzVAyOwKHkYLq/W2eX5sow9MrE/xcbT1jsyOJZa6eVaBSWSKgLgTkoJX0pFzuKuioVmE0535hRoSOmgHEMWQ4gqlSTwLA42g6L61kHtq1ZCKXXiRA54R2aA5ZKV/JwwcZwTdzLpMk1Y9oPUknFmhMu8SUgiX4jRV7LMM+X5KpM7Nw8kYkDaM65gtcCekWSVNPC8kQ5QsceUq+NUafyQ/5IvsoDsJxvkFOp0NNdxNWUSU7ppNVanVyrpyJFjxk+cgka1o8UOSEuO7Dq0cq2DvZjIaoZ6V9zoSZnDeDGvbvOElcc95RzEaTnUTEYjgZNx7rjksGiOpkwWkTHtfsZKxJYex/Xm2haiBTi8IkaaQmWENjOpD0p35h8WTT5ah7Ug8uJOIw5MyosuuqS1bdj9jzyaxeSvwzQHlh+LikQ/gl37sgvGXaf0rihNWZTdrfenr5fFXXF7EA4SwipCSbKgVuIqKb+ZQ/yX2CWTb9XluKDCija0BW4CKUSSgZUm5awjgGn82FqkkFolaR7Y2jF6LHJxGm1IstC0q2WLiTPdSW14lOxhGQXbIbmrKHDpe4oMm+9IwJ3I15d5tpNF9WTd7ZutKdDypijW5XKSjFtPNYq84NfDJjN5hgU2MvKkyxIGMBJqnME5c05tbGz+x6ddcdlpNfW0jx+/t5jU1nDVd1gIrLSJx+Zoz6rIlVYcWgaqAI4vKDLtidTtcVECEDRHvjBQjC5jWDc5CtrgUiZg5BxALMDGNnCzIJ+QT5rF+qu3+vbt/8zTL4A9AKImLRRDOrXpRyno2m2My6qsbk4AWkAV03ybI13hZXh1Cq43KyxbsAN1+xpAWxDQPnc5mVUxd6OydcSzWPeFORRa380lJg7XmKBshLL2cOfRRx2zeNGVYBDicnuP86YpsHSUBq7v1PiUDltWrIU6DU05WXGLD3yiYKukZAhlKkheD6Ac8SfD5oQj6Rdtfq7bpKIjJjlMPxlanowaEDZC4Tp2uNNjgfQdt9/Z1DRY3KLo71gj247poekx6lFbtYOKU2pU978eQKv0UalxAZD5GihQVffpIvPNAaibpLi0UY4zy1LPO2dq4VCt0KIt2rWYKRDTcOT31eIC8xQWg/Tp3YhLjD2VtRc26rF1OXHD2VvXndVRCt1rJDWARlVd6kkpAUgRBuPypdkpuaUlAKUpmQg9O2KDWfrnMOJCCfynJWBvdnSN0Hjzcs6xuHwEqM7InodVrlksjfvxaadRgIv2e0xd8cEiOxR9WI1wudsKFt2CUKAetSZsaUQeElOfljaLL6xEh547PWvcSSuWmOfotwTetbRhui2QB0wA+KqqlAUr4leuuG3EsDEgOb14RpIv2AiHBqE03aV5z1Q1oGjV+hHpYXoWd/V2ndghVOyn3BkBsNSUntYigAU21zJHvur8hX6Qf8lrX2UVTzi2+ZcdGhoaNn5exdCWVaon4y34NFHV960EoDBXeFADqKdgcwDqQxMAziwtqOFN3QVwufkLKbAMYL0UFQos6TWUJBxg9FiziuIU9e8tq27NcIt+kqWFHKXuZLeTWwJQM6AGUE/B5gDUA1FN0ZbdloxeJ1X6+tWl/tTLmZIM0aPzddLD8b6vPneO8mXIho1z9NABRvRkCzRWL5e6pUDdVT2W0uMisoSkdVOlK4XROdkXq9DnrM4Hcd1pPV/kRI1wSeN7Dud62WI075WVFRNiVeLSHhUo9iQtlaYozV23AGpCkpvrJR7JETaApfM6K1dPjQb2vJElOWgDewWgfkU9A9YD6Ir8ZVQG3KuaB6+ImQBURVMSv3X8DwGAx2c0dFqudssOJQBdUYOUjhI1agBL3KcBtOSOOce7SZjNA1iSgaWWuwEQFBLsh5BqAL3y3zWAVA3LQRsJgCcY1S+6HZrgrdo5+Z8CqK90Kx7lHs0+eMhbNBnEd0EmFDeQkU3UhZJL7ypJjJI7IFfi/bwvStzn1ulogy2NEXoF61nYfZbYafRusI9F39YqT1ZSPBrPEqWJ6hShUQKnBGxJOOhZK4lcbhZjGrSLIOr3EgWWZG9Jy5QAhKgd/5M9zJIUNqxT2Sz9absAZAEJPmPfZDgltjVq8aDmbjmvG+kXAei+8LBFU1CzYYFyiiVM3U6TUZmCbikQDWPHhQ0Y5qJSpToAmWYo2SHJNYreF/c31gDqN3olZOSGEv/KS//fAHrFAiValbnD1v4X4FseVQ0KZW5kc3RyZWFtCmVuZG9iagoxIDAgb2JqCjw8Ci9UeXBlIC9PYmpTdG0KL04gMTYKL0ZpcnN0IDEwMgovRmlsdGVyIC9GbGF0ZURlY29kZQovTGVuZ3RoIDIzIDAgUgo+PgpzdHJlYW0NCnicrVJda9swFP0rF/bQhIG+bcmhFJp6ZmErC27GBmkeXFvrvKVSsJXS/vtd2f0YZQ+h64OFpHvu8TlXRwIDBYZBAlwoSIErAxqEycCAkgwyXLHGQRkDXEJiOGIg1Qp4ApplwFPQEhs1aM2AG2TDGvZjg0CCNIHjY7q631mgC/fD02Xnm31tO5hIwog0cDlJCCciuZzClJ77Jq+ChUk+E0yknHHNpVBCvWfiiLGj6cnJM9+yurY9/dQ2PaxTtFKidlw39MzvXQAxYovWbiNiQ/MSbSHgJQcuncUGFYu0tL3fd7Xt0X08n3kXsIoMnI30p8754czH87lt2mru72AdAUmWEAlGcZKhks7v/l0pfYhG2avFiBdi5FuJGRXhO9UXNsCaLvMC6MrehQ0t8PcxAFHK9y9Xv2wdYhCeZnqxvwqDk8+t+43isYxTkiSVGaSZJhoDowRhWQyPJkwaNBAzFAnnvmswF4M6tnkYyWDvv8j1QeQFj+GNyELE/A47GSP8ZG5xw0AMT45bDkL85Rvo13IRP5j8DGE3o7S/J87POJ0eihglxQk/O413nM6r3g6Tpx/t9taGtq7eiXzutw394GrftO4a6LfWnbq+fbx4BedbkK3aG9sfIu4Pkmw7yQ0KZW5kc3RyZWFtCmVuZG9iagoyMyAwIG9iago0NzcKZW5kb2JqCjI0IDAgb2JqCjw8Ci9TaXplIDI1Ci9Sb290IDIgMCBSCi9JbmZvIDMgMCBSCi9JRCBbPDM4RTE0NURFOTJEMjhFQjY1ODlBN0I1NTE4RDZEM0JGPiA8MzhFMTQ1REU5MkQyOEVCNjU4OUE3QjU1MThENkQzQkY+XQovVHlwZSAvWFJlZgovSW5kZXggWzAgMjVdCi9XIFsxIDIgMl0KL0RMIDEyNQovRmlsdGVyIC9GbGF0ZURlY29kZQovTGVuZ3RoIDgyCj4+CnN0cmVhbQ0KeJwlzbsNgDAUQ1G/8CdARMUIrAOiYwbEEOzKHCGXNMcuLFlSjLbPkilILsWPgYMCSqigNm150ph/c2uhgx48DDDCBMGWJ32sV+I44ZY+t0cG+g0KZW5kc3RyZWFtCmVuZG9iagpzdGFydHhyZWYKMjEzNTgKJSVFT0YK",
});

async function generateForm22PDF() {
  validateForm22Coordinates();

  const data = getForm22Data();

  const template = FORM22_TEMPLATES[$("evVehicle")?.checked ? "ev" : "petrol"];
  const templateBytes = Uint8Array.from(atob(template), char => char.charCodeAt(0));

  const pdfDoc = await PDFLib.PDFDocument.load(templateBytes);

  const pages = pdfDoc.getPages();

  if (pages.length !== 2) {
    throw new Error(
      `Expected a 2-page Form 22 template, but found ${pages.length} page(s).`,
    );
  }

  const font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);

  // Apply the exact same field positions to both pages.
  for (const page of pages) {
    for (const [fieldName, position] of Object.entries(FORM22_COORDS)) {
      const text = String(data[fieldName] || "").trim();

      if (!text) continue;

      page.drawText(text, {
        x: position.x,
        y: position.y,
        size: position.fontSize,
        font,
        color: PDFLib.rgb(0, 0, 0),
        maxWidth: page.getWidth() - position.x - 20,
      });
    }
  }

  const pdfBytes = await pdfDoc.save();

  return new Blob([pdfBytes], {
    type: "application/pdf",
  });
}

/*
  Export the existing invoice preview as a PDF Blob.
  The existing invoice layout and its CSS remain in use.
*/

async function generateInvoicePDF() {
  const invoiceElement = $("invoice");

  if (!invoiceElement) {
    throw new Error('Invoice preview element "#invoice" was not found.');
  }

  const rect = invoiceElement.getBoundingClientRect();

  if (
    invoiceElement.offsetWidth === 0 ||
    invoiceElement.offsetHeight === 0 ||
    rect.width === 0 ||
    rect.height === 0
  ) {
    throw new Error("Invoice preview is hidden or has zero dimensions.");
  }

  // Wait for the invoice preview to finish rendering.
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Wait for invoice images to load.
  const images = Array.from(invoiceElement.querySelectorAll("img"));

  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        });
      }

      if (img.decode && img.naturalWidth > 0) {
        try {
          await img.decode();
        } catch (_) {}
      }
    }),
  );

  // Load html2canvas if it is not already available.
  if (typeof window.html2canvas !== "function") {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");

      script.src =
        "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";

      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load html2canvas."));

      document.head.appendChild(script);
    });
  }

  // Capture the invoice as a high-resolution PNG canvas.
  const canvas = await window.html2canvas(invoiceElement, {
    scale: 3,
    backgroundColor: "#ffffff",
    useCORS: true,
    allowTaint: false,
    logging: false,
    width: invoiceElement.scrollWidth,
    height: invoiceElement.scrollHeight,
    windowWidth: Math.max(
      document.documentElement.clientWidth,
      invoiceElement.scrollWidth,
    ),
    onclone: (clonedDocument) => {
      const clonedInvoice = clonedDocument.getElementById("invoice");

      if (clonedInvoice) {
        Object.assign(clonedInvoice.style, {
          display: "block",
          visibility: "visible",
          opacity: "1",
          backgroundColor: "#ffffff",
          color: "#000000",
          height: "auto",
          maxHeight: "none",
          overflow: "visible",
        });
      }
    },
  });

  if (!canvas.width || !canvas.height) {
    throw new Error("Invoice PNG generation returned an empty canvas.");
  }

  // Convert the canvas to a PNG blob.
  const pngBlob = await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not convert the invoice canvas to PNG."));
      }
    }, "image/png");
  });

  if (pngBlob.size < 500) {
    throw new Error("The generated invoice PNG is empty or invalid.");
  }

  // Create an A4 portrait PDF from the PNG.
  if (!window.PDFLib) {
    throw new Error("pdf-lib did not load.");
  }

  const pdfDoc = await PDFLib.PDFDocument.create();

  const A4_WIDTH = 595.28;
  const A4_HEIGHT = 841.89;
  const margin = 18;

  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);

  const pngBytes = await pngBlob.arrayBuffer();
  const embeddedPng = await pdfDoc.embedPng(pngBytes);

  // Fit the entire invoice image onto one A4 page,
  // preserving its aspect ratio without stretching.
  const availableWidth = A4_WIDTH - margin * 2;
  const availableHeight = A4_HEIGHT - margin * 2;

  const scale = Math.min(
    availableWidth / embeddedPng.width,
    availableHeight / embeddedPng.height,
  );

  const drawWidth = embeddedPng.width * scale;
  const drawHeight = embeddedPng.height * scale;

  page.drawImage(embeddedPng, {
    x: (A4_WIDTH - drawWidth) / 2,
    y: (A4_HEIGHT - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  });

  const pdfBytes = await pdfDoc.save();

  const pdfBlob = new Blob([pdfBytes], {
    type: "application/pdf",
  });

  if (pdfBlob.size < 500) {
    throw new Error("Invoice PDF generation failed.");
  }

  const signature = await pdfBlob.slice(0, 5).text();

  if (signature !== "%PDF-") {
    throw new Error("The generated invoice PDF is invalid.");
  }

  console.log(`Invoice PNG generated: ${pngBlob.size} bytes`);

  console.log(`Invoice PDF generated: ${pdfBlob.size} bytes`);

  return pdfBlob;
}

function updateDownloadFormatLabel() {
  const button = $("generateBundleBtn");
  if (!button || button.disabled) return;
  button.textContent = $("downloadFormat")?.value === "pdf"
    ? "Download Invoice + Form 22 PDFs (CTRL + S)"
    : "Generate Invoice + Form 22 ZIP (CTRL + S)";
}
let zipGenerationInProgress = false;
async function generateInvoiceAndForm22ZIP() {
  if (zipGenerationInProgress) return;
  if (!window.HRInvoiceAuth?.isAuthenticated()) return notifyError("Sign in to generate invoices.");
  if (!validateInvoiceFields()) return;
  const button = $("generateBundleBtn");

  if (button.disabled) return;

  const format = $("downloadFormat")?.value === "pdf" ? "pdf" : "zip";
  const formatControl = $("downloadFormat");

  zipGenerationInProgress = true;
  button.disabled = true;
  if (formatControl) formatControl.disabled = true;
  button.textContent = "Generating PDFs...";
  // Persistent loading notification: no close button or timer.
  showDownloadToast("Generating Invoice + Form 22...", "loading");
  try {
    // Refresh identity from NDC Server before exporting documents.
    await window.HRInvoiceAuth.verify();
    update();

    if (!window.PDFLib) {
      throw new Error("pdf-lib did not load.");
    }

    if (format === "zip" && !window.JSZip) {
      throw new Error("JSZip did not load.");
    }

    if (typeof window.html2pdf !== "function") {
      throw new Error("html2pdf.js did not load.");
    }

    // Generate both files.
    const [form22Blob, invoiceBlob] = await Promise.all([
      generateForm22PDF(),
      generateInvoicePDF(),
    ]);

    const invoiceNumber = value("invoiceNo") || "Invoice";
    const download = (blob, filename) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    if (format === "pdf") {
      download(invoiceBlob, `${invoiceNumber}_Invoice.pdf`);
      await new Promise(resolve => setTimeout(resolve, 500));
      download(form22Blob, `${invoiceNumber}_Form22.pdf`);
      showDownloadToast("Both PDF downloads requested. Allow multiple downloads if prompted.", "success");
    } else {
      const zip = new JSZip();
      zip.file("Form22.pdf", form22Blob);
      zip.file("Invoice.pdf", invoiceBlob);
      const zipBlob = await zip.generateAsync({
        type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 },
      });
      const zipFilename = `${invoiceNumber}_Invoice_Form22.zip`;
      download(zipBlob, zipFilename);
      showDownloadToast(`${zipFilename} download requested`, "success");
    }
  } catch (error) {
    console.error("Invoice/Form 22 Document generation failed:", error);
    notifyError(
      `Document generation failed: ${error.message || "Unknown error"}`,
      6000,
    );
    alert(
      "Could not generate the documents.\n\n" +
        error.message +
        "\n\nCheck the browser console for more details.",
    );
  } finally {
    zipGenerationInProgress = false;
    button.disabled = false;
    if (formatControl) formatControl.disabled = false;
    updateDownloadFormatLabel();
  }
}

$("generateBundleBtn").addEventListener("click", generateInvoiceAndForm22ZIP);
$("downloadFormat")?.addEventListener("change", updateDownloadFormatLabel);
updateDownloadFormatLabel();

/* ==========================================
   INVOICE AUTO-SAVE + RELOAD PROTECTION
========================================== */

const DRAFT_STORAGE_KEY = "ndc_invoice_draft_v1"; // Legacy key is never used for dealer data.
const dealerIdentityFields = new Set(["seller", "sellerAddress", "gstin", "sellerPhone", "sellerState", "stateCode", "dealer"]);
let remoteDraftTimer = null;
let savedDealerFields = {};
let draftReady = false;
let draftQueue = Promise.resolve();
let draftRestoreGeneration = 0;

function setDealerDraftState(state) {
  const busy = state !== "ready";
  const form = document.querySelector("#hrAppShell .form-body");
  if (form) {
    form.inert = busy;
    form.setAttribute("aria-busy", String(busy));
  }
  const status = $("hrDraftStatus");
  const retry = $("hrDraftRetry");
  if (status) {
    status.hidden = state === "ready";
    status.textContent = state === "loading"
      ? "Loading saved invoice draft…"
      : state === "error" ? "Saved draft unavailable — retry before editing." : "";
  }
  if (retry) retry.hidden = state !== "error";
}

window.resetHRInvoiceDraft = () => {
  draftRestoreGeneration++;
  draftReady = false;
  clearTimeout(remoteDraftTimer);
  clearTimeout(draftSaveTimer);
  savedDealerFields = {};
  setDealerDraftState("ready");
};

window.updateHRInvoiceDealerPreview = () => {
  toggleSignStamp(false);
  update();
};

window.restoreHRInvoiceDealerDraft = async function () {
  if (!window.HRInvoiceAuth?.isAuthenticated()) return;
  const account = window.HRInvoiceAuth.getDealer()?.id;
  const generation = ++draftRestoreGeneration;
  draftReady = false;
  setDealerDraftState("loading");
  try {
    const response = await window.HRInvoiceAuth.request("/api/hrinvoice/draft");
    // An old request must never overwrite another dealer's data after logout.
    if (generation !== draftRestoreGeneration ||
        window.HRInvoiceAuth.getDealer()?.id !== account) return;
    for (const el of document.querySelectorAll("#hrAppShell .form-body input, #hrAppShell .form-body textarea, #hrAppShell .form-body select")) {
      if (dealerIdentityFields.has(el.id) || el.id === "supply") continue;
      if (el.type === "checkbox" || el.type === "radio") el.checked = el.defaultChecked;
      else if (el.tagName === "SELECT") el.selectedIndex = Math.max(0, Array.from(el.options).findIndex(o => o.defaultSelected));
      else el.value = el.defaultValue;
    }
    setCurrentInvoiceDate();
    isRestoringDraft = true;
    try {
      for (const [id, field] of Object.entries(response.draft || {})) {
        if (dealerIdentityFields.has(id) || ["date", "cgstRate", "sgstRate"].includes(id)) continue;
        const el = $(id);
        if (!el || !field || el.type === "file" || el.type === "password") continue;
        if (el.type === "checkbox" || el.type === "radio") el.checked = Boolean(field.checked);
        else if (typeof field.value === "string") el.value = field.value;
      }
    } finally { isRestoringDraft = false; }
    normalizeInvoiceNumber();
    $("cgstRate").value = $("sgstRate").value = $("evVehicle").checked ? 2.5 : 9;
    toggleSignStamp(false);
    toggleHpField();
    updatePageTitle();
    updateDownloadFormatLabel();
    savedDealerFields = collectInvoiceDraft();
    draftReady = true;
    update();
    setDealerDraftState("ready");
  } catch (error) {
    if (generation === draftRestoreGeneration &&
        window.HRInvoiceAuth.getDealer()?.id === account) {
      // Prevent accidentally overwriting an existing remote draft after a failed fetch.
      draftReady = false;
      setDealerDraftState("error");
    }
    throw error;
  }
};

$("hrDraftRetry")?.addEventListener("click", () => {
  window.restoreHRInvoiceDealerDraft().catch(error =>
    notifyError("Could not load saved invoice draft: " + error.message));
});

let draftSaveTimer = null;
let isRestoringDraft = false;

// Collect entered form values.

function collectInvoiceDraft() {
  const draft = {};

  document
    .querySelectorAll("#hrAppShell input[id], #hrAppShell textarea[id], #hrAppShell select[id]")
    .forEach((el) => {
      // Never save the invoice date in localStorage.
      if (dealerIdentityFields.has(el.id)) return;
      if (el.id === "date") return;
      if (el.id === "cgstRate") return;
      if (el.id === "sgstRate") return;
      // File inputs and passwords cannot be restored safely.
      if (el.type === "file" || el.type === "password") return;

      if (el.type === "checkbox" || el.type === "radio") {
        draft[el.id] = {
          type: el.type,
          checked: el.checked,
          value: el.value,
        };
      } else {
        draft[el.id] = {
          type: el.type,
          value: el.value,
        };
      }
    });

  return draft;
}

// Save current form values locally in this browser.
function saveInvoiceDraft(flushImmediately = false) {
  if (!draftReady || isRestoringDraft || !window.HRInvoiceAuth?.isAuthenticated()) return Promise.resolve();
  clearTimeout(remoteDraftTimer);
  const account = window.HRInvoiceAuth.getDealer()?.id;
  const persist = async () => {
    if (!draftReady || window.HRInvoiceAuth.getDealer()?.id !== account) return;
    const current = collectInvoiceDraft();
    const fields = Object.fromEntries(Object.entries(current).filter(([key, val]) => JSON.stringify(val) !== JSON.stringify(savedDealerFields[key])));
    if (!Object.keys(fields).length) return;
    await window.HRInvoiceAuth.request("/api/hrinvoice/draft", { method: "PATCH", body: { fields }, keepalive: flushImmediately });
    if (draftReady && window.HRInvoiceAuth.getDealer()?.id === account) Object.assign(savedDealerFields, fields);
  };
  const enqueue = () => { draftQueue = draftQueue.catch(() => {}).then(persist); return draftQueue; };
  if (flushImmediately) return enqueue().catch(error => { console.error("Dealer draft save failed:", error.message); throw error; });
  remoteDraftTimer = setTimeout(() => enqueue().catch(error => notifyError("Account settings not saved: " + error.message)), 250);
}
window.flushHRInvoiceDraft = () => { clearTimeout(draftSaveTimer); return saveInvoiceDraft(true); };

// Debounce frequent keystrokes slightly.
function scheduleInvoiceDraftSave() {
  if (isRestoringDraft) return;

  clearTimeout(draftSaveTimer);

  draftSaveTimer = setTimeout(saveInvoiceDraft, 150);
}

// Restore previously saved values.
// Dealer drafts restore only after server authentication (see auth.js).
const invoiceDraftRestored = false;
// Retain old local draft data for manual recovery, but never restore it into a different dealer account.

// Always initialize the invoice date using the current local time.
function setCurrentInvoiceDate() {
  const dateField = $("date");
  if (!dateField) return;

  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());

  if (dateField.type === "datetime-local") {
    dateField.value = now.toISOString().slice(0, 16);
  } else if (dateField.type === "date") {
    dateField.value = now.toISOString().slice(0, 10);
  }

  // Update the printed invoice preview.
  update();
}

setCurrentInvoiceDate();

// Save changes made to any form field.
$("hrAppShell").addEventListener("input", scheduleInvoiceDraftSave);
$("hrAppShell").addEventListener("change", scheduleInvoiceDraftSave);

// Save immediately when the page becomes hidden or is closed.
window.addEventListener("pagehide", () => {
  clearTimeout(draftSaveTimer);
  saveInvoiceDraft(true).catch(() => {});
});

// Warn before an accidental reload or tab close.
window.addEventListener("beforeunload", (event) => {
  // Ensure the latest values are saved before leaving.
  clearTimeout(draftSaveTimer);
  saveInvoiceDraft(true).catch(() => {});

  event.preventDefault();
  event.returnValue = "";
});

// Optional: clear the saved draft when deliberately starting fresh.
function deleteSavedInvoiceDraft() {
  clearTimeout(remoteDraftTimer);
  if (window.HRInvoiceAuth?.isAuthenticated()) {
    window.HRInvoiceAuth.request("/api/hrinvoice/draft", { method: "DELETE" })
      .catch(error => console.error("Dealer draft deletion failed:", error.message));
  }
}

// Automatically calculate ex-showroom price from Insurance IDV.
// IDV = 95% of ex-showroom price.
$("insuranceIdv").addEventListener("input", () => {
  const idvField = $("insuranceIdv");
  const exShowroomField = $("exShowroom");

  if (idvField.value.trim() === "") {
    update();
    return;
  }

  const idv = Number(idvField.value);

  if (Number.isFinite(idv) && idv > 0) {
    exShowroomField.value = (idv / 0.95).toFixed(2);
  } else {
    exShowroomField.value = "";
  }

  // Refresh tax calculations and the invoice preview.
  update();
});

/* =========================================
   NDC INVOICE SYSTEM — KEYBOARD SHORTCUTS
   Ctrl + X = Clear Form and Reload
   Ctrl + S = Generate Invoice + Form 22 ZIP
========================================= */

let saveShortcutHeld = false;
document.addEventListener("keyup", (event) => {
  if (event.key.toLowerCase() === "s" || event.key === "Control") saveShortcutHeld = false;
});
window.addEventListener("blur", () => { saveShortcutHeld = false; });

document.addEventListener("keydown", function (event) {
  // Ignore shortcuts while the user is using browser/system
  // combinations involving Alt or the Windows/Command key.
  if (!event.ctrlKey || event.altKey || event.metaKey) return;

  const key = event.key.toLowerCase();

  // Ctrl + e: Clear Form and Reload
  if (key === "e") {
    event.preventDefault();

    const clearButton = document.getElementById("clearBtn");

    if (clearButton && !clearButton.disabled) {
      clearButton.click();
    }
  }

  // Ctrl + S: Generate Invoice + Form 22 ZIP
  if (key === "s") {
    event.preventDefault();
    // Holding Ctrl+S must not start another export after the first finishes.
    if (event.repeat || saveShortcutHeld) return;
    saveShortcutHeld = true;
    generateInvoiceAndForm22ZIP();
  }
  if (key === "p") {
    event.preventDefault();
    if (!validateInvoiceFields()) return;
    window.print();
  }
});

const customerInput = $("customer");

function updatePageTitle() {
  const customerName = customerInput.value.trim();

  document.title = customerName
    ? `INVOICE-${customerName}`
    : "NDC INVOICE SYSTEM";
}

const payment = $("payment");
const hpfeild = $("hpfeild");

function toggleHpField() {
  hpfeild.classList.toggle("hidden", payment.value === "---");
}

payment.addEventListener("change", toggleHpField);

// Apply on page load
toggleHpField();

/* ==========================================
   SESSION-ONLY SIGNATURE STAMP TOGGLE
========================================== */

const includeSignStamp = $("includeSignStamp");
const signStampImage = $("signStampImage");

function toggleSignStamp(showNotification = false) {
  if (!includeSignStamp || !signStampImage) return;

  signStampImage.classList.toggle("hidden", !includeSignStamp.checked || !window.HRInvoiceAuth?.getDealer()?.stampUrl);
  if (showNotification) {
    notifyInfo(
      includeSignStamp.checked
        ? "Signature stamp included"
        : "Signature stamp excluded",
    );
  }
}

if (includeSignStamp && signStampImage) {
  // Default checked state comes from index.html.
  toggleSignStamp();

  // Apply changes immediately to the invoice preview.
  includeSignStamp.addEventListener("change", () => toggleSignStamp(true));
}

/* ==========================================
   EV VEHICLE — GST RATE TOGGLE
========================================== */

const evVehicle = $("evVehicle");
const cgstRate = $("cgstRate");
const sgstRate = $("sgstRate");

function updateGSTRates() {
  const isEV = evVehicle.checked;

  const rate = isEV ? 2.5 : 9;

  cgstRate.value = rate;
  sgstRate.value = rate;

  update();
  scheduleInvoiceDraftSave();
  notifyInfo(
    isEV
      ? "EV mode enabled — CGST 2.5% and SGST 2.5%"
      : "Standard mode enabled — CGST 9% and SGST 9%",
  );
}

if (evVehicle && cgstRate && sgstRate) {
  evVehicle.addEventListener("change", updateGSTRates);
}
