(() => {
  "use strict";
  // Set only after Daniel has verified the event and its approval rules.
  const eventPath = "";
  if (!/^[a-z0-9_-]+\/[a-z0-9_-]+$/i.test(eventPath)) return;

  const button = document.querySelector("#show-times");
  const calendar = document.querySelector("#calendar");
  const status = document.querySelector("#status");
  const track = name => window.dispatchEvent(new CustomEvent("360:booking", { detail: name }));
  const seen = new Set();
  button.hidden = false;
  status.textContent = "";
  button.addEventListener("click", () => {
    track("booking_started");
    button.hidden = true;
    const stage = calendar.closest(".booking-stage");
    stage.classList.add("open");
    status.tabIndex = -1;
    status.textContent = "Loading available times…";
    status.focus({ preventScroll: true });
    calendar.hidden = false;
    if (matchMedia("(max-width: 960px)").matches) document.querySelector(".rates").scrollIntoView({ block: "start" });
    else document.querySelector(".schedule").scrollIntoView({ block: "start" });
    let ready = false;
    let failed = false;
    const timer = setTimeout(fail, 18000);
    function fail() {
      if (failed || ready) return;
      failed = true;
      clearTimeout(timer);
      calendar.hidden = true;
      status.textContent = "The calendar couldn’t load. ";
      const contact = document.createElement("a");
      contact.href = "/index.html#contact";
      contact.textContent = "Request a time with Daniel";
      status.append(contact);
      track("booking_error");
    }
    function on(action, callback) {
      window.Cal("on", { action, callback });
    }

    // Default namespace queue for the official inline embed.
    const cal = window.Cal = function () { cal.q.push(arguments); };
    Object.assign(cal, { q: [], ns: {}, loaded: true, config: { forwardQueryParams: false } });
    cal("init", { origin: "https://cal.com" });
    on("linkFailed", fail);
    on("bookerReady", () => {
      if (failed || ready) return;
      ready = true;
      clearTimeout(timer);
      status.textContent = "";
      const frame = calendar.querySelector("iframe");
      if (frame) frame.title = "Training session requests";
      track("booking_widget_loaded");
    });
    on("bookingSuccessfulV2", e => {
      const data = e.detail?.data;
      if (failed || !ready || typeof data?.status !== "string" ||
          data.status.toUpperCase() !== "PENDING" || typeof data.uid !== "string" ||
          !data.uid.trim() || seen.has(data.uid)) return;
      seen.add(data.uid);
      status.textContent = "Request received. Your session is awaiting Daniel’s approval.";
      track("booking_requested");
    });
    cal("inline", { elementOrSelector: "#calendar", calLink: eventPath,
      config: { layout: "month_view", theme: "dark" } });
    cal("ui", {
      theme: "dark", hideEventTypeDetails: true,
      cssVarsPerTheme: { dark: { "cal-brand": "#ed1c24", "cal-brand-emphasis": "#b51119", "cal-brand-text": "#ffffff" } }
    });
    const script = document.createElement("script");
    script.src = "https://app.cal.com/embed/embed.js";
    script.onerror = fail;
    document.head.appendChild(script);
  }, { once: true });
})();
