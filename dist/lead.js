(() => {
  const config = window.GOODWOOD_LEAD_CONFIG || {};
  const dataLayer = window.dataLayer = window.dataLayer || [];
  const tagId = config.tagId || "";
  let gtag;

  if (/^(GTM-[A-Z0-9]+|G-[A-Z0-9]+|AW-\d+)$/.test(tagId)) {
    const tag = document.createElement("script");
    tag.async = true;
    if (tagId.startsWith("GTM-")) {
      dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      tag.src = `https://www.googletagmanager.com/gtm.js?id=${tagId}`;
    } else {
      gtag = function () { dataLayer.push(arguments); };
      window.gtag = gtag;
      gtag("js", new Date());
      gtag("config", tagId);
      if (/^G-[A-Z0-9]+$/.test(config.ga4Id || "")) gtag("config", config.ga4Id);
      tag.src = `https://www.googletagmanager.com/gtag/js?id=${tagId}`;
    }
    document.head.append(tag);
  }

  function track(event, conversionLabel, transactionId) {
    const details = { project: "Goodwood Residence" };
    if (!gtag) {
      dataLayer.push({ event, ...details });
      return;
    }
    gtag("event", event, details);
    if (tagId.startsWith("AW-") && /^[A-Za-z0-9_-]+$/.test(conversionLabel || "")) {
      gtag("event", "conversion", {
        send_to: `${tagId}/${conversionLabel}`,
        ...(transactionId ? { transaction_id: transactionId } : {}),
      });
    }
  }

  document.querySelectorAll("[data-whatsapp-viewing], [data-whatsapp-enquiry]").forEach(link => {
    link.addEventListener("click", () => {
      track("whatsapp_click", config.whatsappConversionLabel);
    });
  });

  const form = document.querySelector(".register-form");
  const submit = form.querySelector('[type="submit"]');
  const feedback = form.querySelector(".register-error");
  const success = document.querySelector(".register-success");
  const fields = Object.fromEntries(["name", "countryCode", "phone", "email", "layout"].map(key => [key, form.elements.namedItem(key)]));
  const startedAt = Date.now();
  let active;
  let previousAttempt;

  const company = document.createElement("input");
  company.type = "text";
  company.name = "company";
  company.tabIndex = -1;
  company.autocomplete = "off";
  company.hidden = true;
  form.append(company);

  function gatewaySettings() {
    try {
      const endpoint = new URL(config.endpoint);
      const origin = new URL(config.receiptOrigin);
      if (endpoint.origin === "https://script.google.com" &&
          /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint.pathname) &&
          !endpoint.search && !endpoint.hash && !endpoint.username && !endpoint.password &&
          origin.origin === config.receiptOrigin && origin.protocol === "https:" &&
          origin.hostname.endsWith(".googleusercontent.com")) {
        return { endpoint: endpoint.href, origin: origin.origin };
      }
    } catch {
      return null;
    }
    return null;
  }

  const gateway = gatewaySettings();

  function showError(message) {
    feedback.textContent = message;
    feedback.hidden = false;
  }

  function setBusy(busy) {
    submit.disabled = busy;
    form.setAttribute("aria-busy", String(busy));
    Object.values(fields).forEach(field => { field.disabled = busy; });
  }

  function finish() {
    const attempt = active;
    active = null;
    window.clearTimeout(attempt.timer);
    attempt.post.remove();
    attempt.frame.remove();
    setBusy(false);
    return attempt.requestId;
  }

  window.addEventListener("message", event => {
    const receipt = event.data;
    if (!active || event.origin !== gateway.origin || receipt?.type !== "goodwood-lead-result" ||
        receipt.requestId !== active.requestId || typeof receipt.success !== "boolean" ||
        (receipt.success && receipt.leadId !== active.requestId)) return;
    const requestId = finish();
    if (!receipt.success) {
      showError("We couldn’t save your registration. Please check your details and try again.");
      return;
    }
    previousAttempt = null;
    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.focus();
    track("generate_lead", config.registrationConversionLabel, requestId);
  });

  function internationalPhone() {
    const input = fields.phone.value.trim().replace(/[\s().-]/g, "");
    const code = fields.countryCode.value;
    if (!/^\+\d{1,4}$/.test(code) || !/^\+?\d+$/.test(input)) return "";
    if (input.startsWith("+")) return input.startsWith(code) ? input : "";
    const country = fields.countryCode.selectedOptions[0]?.dataset.country;
    const national = ["IT", "SM", "VA"].includes(country) ? input : input.replace(/^0/, "");
    return code + national;
  }

  for (const input of [fields.name, fields.phone, fields.countryCode]) {
    input.addEventListener("input", () => {
      fields.name.setCustomValidity("");
      fields.phone.setCustomValidity("");
    });
  }

  document.querySelectorAll("[data-layout-interest]").forEach(link => {
    link.addEventListener("click", () => { fields.layout.value = link.dataset.layoutInterest; });
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!gateway || active || !success.hidden) return;
    const name = fields.name.value.trim();
    const phone = internationalPhone();
    fields.name.setCustomValidity(name ? "" : "Enter your name.");
    fields.phone.setCustomValidity(/^\+[1-9]\d{7,14}$/.test(phone) ? "" : "Enter a valid WhatsApp number for the selected country.");
    if (!form.reportValidity()) return;
    feedback.hidden = true;

    const query = new URLSearchParams(window.location.search);
    const payload = {
      name, phone,
      email: fields.email.value.trim(),
      layout: fields.layout.value,
      company: company.value,
      startedAt: String(startedAt),
      origin: window.location.origin,
      source: "Goodwood website",
      utmSource: (query.get("utm_source") || "").slice(0, 100),
      utmMedium: (query.get("utm_medium") || "").slice(0, 100),
      utmCampaign: (query.get("utm_campaign") || "").slice(0, 150),
    };
    const signature = JSON.stringify(payload);
    const requestId = previousAttempt?.signature === signature ? previousAttempt.requestId : crypto.randomUUID();
    previousAttempt = { signature, requestId };

    const frame = document.createElement("iframe");
    frame.name = `goodwood-receipt-${requestId}`;
    frame.hidden = true;
    frame.title = "Registration receipt";

    const post = document.createElement("form");
    post.hidden = true;
    post.method = "post";
    post.action = gateway.endpoint;
    post.target = frame.name;
    for (const [key, value] of Object.entries({ ...payload, requestId })) {
      const field = document.createElement("input");
      field.type = "hidden";
      field.name = key;
      field.value = value;
      post.append(field);
    }
    document.body.append(frame, post);

    const timer = window.setTimeout(() => {
      finish();
      showError("We couldn’t confirm your registration. Please try again.");
    }, 35000);
    active = { frame, post, timer, requestId };
    setBusy(true);
    post.submit();
  });

  form.hidden = false;
  if (!gateway) {
    submit.disabled = true;
    showError("Online registration is temporarily unavailable.");
  }
})();
