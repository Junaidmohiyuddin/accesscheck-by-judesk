// Functions injected into the active tab via chrome.scripting.executeScript({ func }).
// Each function must be fully self-contained (no references to outer closures) because
// the scripting API serializes it and runs it inside the target page's isolated world.
// Exposed on window so popup.js can pass them directly as the `func` option.

window.ACInjected = {
  // Runs axe-core (already loaded into the page via a prior files-injection) plus a
  // lightweight automated contrast pass, and returns plain data only.
  runAxeScan: async function () {
    const axeResults = await window.axe.run(document, {
      resultTypes: ["violations", "incomplete", "passes", "inapplicable"],
    });

    const NON_RENDERED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
    function isRenderedElement(el) {
      if (NON_RENDERED_TAGS.has(el.tagName)) return false;
      const style = getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden";
    }
    function hasDirectText(el) {
      if (!isRenderedElement(el)) return false;
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim().length > 0) return true;
      }
      return false;
    }
    function parseColorLocal(str) {
      if (!str) return null;
      const m = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/i);
      if (!m) return null;
      return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
    }
    function relLum(c) {
      const s = [c.r, c.g, c.b].map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
    }
    function ratioOf(a, b) {
      const la = relLum(a), lb = relLum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }
    function toHex(c) {
      const h = (v) => Math.round(v).toString(16).padStart(2, "0");
      return `#${h(c.r)}${h(c.g)}${h(c.b)}`.toUpperCase();
    }
    function hasBgImage(el) {
      const v = getComputedStyle(el).backgroundImage;
      return v && v !== "none";
    }
    function hasBgImageAncestorOf(el) {
      let p = el.parentElement;
      while (p) {
        if (hasBgImage(p)) return true;
        p = p.parentElement;
      }
      return false;
    }
    function cssPath(el) {
      if (el.id) return `#${el.id}`;
      const parts = [];
      let node = el;
      while (node && node.nodeType === 1 && parts.length < 6) {
        let sel = node.tagName.toLowerCase();
        if (typeof node.className === "string" && node.className.trim()) {
          sel += "." + node.className.trim().split(/\s+/).slice(0, 2).join(".");
        }
        const sibs = node.parentElement
          ? Array.from(node.parentElement.children).filter((c) => c.tagName === node.tagName)
          : [];
        if (sibs.length > 1) sel += `:nth-of-type(${sibs.indexOf(node) + 1})`;
        parts.unshift(sel);
        node = node.parentElement;
      }
      return parts.join(" > ");
    }

    const contrastIssues = [];
    const all = document.body ? document.body.querySelectorAll("*") : [];
    let count = 0;
    for (const el of all) {
      if (count >= 500) break;
      if (!hasDirectText(el)) continue;
      const style = getComputedStyle(el);
      const fg = parseColorLocal(style.color);
      if (!fg) continue;
      let bgEl = el, bg = null, uncertain = false;
      while (bgEl) {
        const parsed = parseColorLocal(getComputedStyle(bgEl).backgroundColor);
        if (parsed && parsed.a > 0) {
          if (parsed.a < 1) uncertain = true;
          bg = parsed;
          break;
        }
        bgEl = bgEl.parentElement;
      }
      if (!bg) {
        // No ancestor declares a background color at all — the page renders its
        // default white canvas here, which is a reliable (not uncertain) value.
        bg = { r: 255, g: 255, b: 255, a: 1 };
      }
      if (hasBgImage(el) || hasBgImageAncestorOf(el)) uncertain = true;
      const ratio = ratioOf(fg, bg);
      const fontSize = parseFloat(style.fontSize) || 16;
      const fontWeight = parseInt(style.fontWeight, 10) || 400;
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const required = isLarge ? 3 : 4.5;
      contrastIssues.push({
        selector: cssPath(el),
        text: el.textContent.trim().slice(0, 80),
        foreground: toHex(fg),
        background: toHex(bg),
        ratio: Math.round(ratio * 100) / 100,
        isLargeText: isLarge,
        requiredRatio: required,
        passes: uncertain ? null : ratio >= required,
        manualReviewRequired: uncertain,
      });
      count++;
    }

    return {
      axeResults,
      contrastIssues,
      pageTitle: document.title || "",
      pageUrl: location.href,
    };
  },

  // Draws a temporary, non-destructive outline around the element matching `selector`
  // and scrolls it into view. Never edits page content.
  highlightSelector: function (selector) {
    const OVERLAY_ID = "accesscheck-by-judesk-highlight-overlay";
    const existing = document.getElementById(OVERLAY_ID);
    if (existing) existing.remove();

    let el = null;
    try {
      el = document.querySelector(selector);
    } catch (e) {
      return { found: false };
    }
    if (!el) return { found: false };

    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const rect = el.getBoundingClientRect();
    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.style.position = "fixed";
    overlay.style.left = rect.left - 3 + "px";
    overlay.style.top = rect.top - 3 + "px";
    overlay.style.width = rect.width + 6 + "px";
    overlay.style.height = rect.height + 6 + "px";
    overlay.style.border = "3px solid #E63946";
    overlay.style.borderRadius = "4px";
    overlay.style.boxShadow = "0 0 0 2px #FFFFFF, 0 0 12px rgba(230,57,70,0.8)";
    overlay.style.zIndex = "2147483647";
    overlay.style.pointerEvents = "none";
    overlay.style.transition = "opacity 0.3s ease";
    document.documentElement.appendChild(overlay);
    setTimeout(() => {
      overlay.style.opacity = "0";
      setTimeout(() => overlay.remove(), 350);
    }, 2500);
    return { found: true };
  },

  // Extracts the page's accessible structure (headings, landmarks, links, buttons,
  // images, forms) without transmitting or storing full page HTML.
  extractStructure: function () {
    function accessibleName(el) {
      const aria = el.getAttribute("aria-label");
      if (aria && aria.trim()) return aria.trim();
      const labelledby = el.getAttribute("aria-labelledby");
      if (labelledby) {
        const ref = document.getElementById(labelledby);
        if (ref && ref.textContent.trim()) return ref.textContent.trim();
      }
      if (el.textContent && el.textContent.trim()) return el.textContent.trim().slice(0, 100);
      if (el.getAttribute("title")) return el.getAttribute("title");
      if (el.tagName === "IMG" && el.hasAttribute("alt")) return el.getAttribute("alt");
      return "";
    }

    const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((h) => ({
      level: parseInt(h.tagName[1], 10),
      text: h.textContent.trim().slice(0, 150),
      empty: h.textContent.trim().length === 0,
    }));

    const landmarkSelectors = [
      ["main", "main"],
      ["nav", "navigation"],
      ["header", "banner"],
      ["footer", "contentinfo"],
      ["aside", "complementary"],
      ["[role='main']", "main"],
      ["[role='navigation']", "navigation"],
      ["[role='banner']", "banner"],
      ["[role='contentinfo']", "contentinfo"],
      ["[role='complementary']", "complementary"],
    ];
    const seen = new Set();
    const landmarks = [];
    for (const [sel, role] of landmarkSelectors) {
      document.querySelectorAll(sel).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        landmarks.push({ role, name: accessibleName(el) || null });
      });
    }

    const links = Array.from(document.querySelectorAll("a[href]")).slice(0, 300).map((a) => ({
      text: a.textContent.trim().slice(0, 120),
      href: a.getAttribute("href") || "",
      empty: a.textContent.trim().length === 0 && !a.getAttribute("aria-label"),
    }));

    const buttons = Array.from(document.querySelectorAll("button, [role='button'], input[type='button'], input[type='submit']"))
      .slice(0, 300)
      .map((b) => ({
        name: accessibleName(b),
        disabled: b.disabled === true || b.getAttribute("aria-disabled") === "true",
        empty: accessibleName(b).length === 0,
      }));

    const images = Array.from(document.querySelectorAll("img")).slice(0, 300).map((img) => ({
      src: (img.getAttribute("src") || "").slice(0, 150),
      hasAlt: img.hasAttribute("alt"),
      altEmpty: img.hasAttribute("alt") && img.getAttribute("alt").trim() === "",
      altText: (img.getAttribute("alt") || "").slice(0, 150),
    }));

    const forms = Array.from(document.querySelectorAll("form")).map((form) => {
      const inputs = Array.from(form.querySelectorAll("input, select, textarea"));
      return {
        fieldCount: inputs.length,
        fields: inputs.slice(0, 50).map((input) => {
          const id = input.id;
          const hasLabel = !!(id && document.querySelector(`label[for="${CSS.escape(id)}"]`));
          const wrappedLabel = !!input.closest("label");
          return {
            type: input.type || input.tagName.toLowerCase(),
            name: input.name || "",
            hasLabel: hasLabel || wrappedLabel,
            hasAriaLabel: !!(input.getAttribute("aria-label") || input.getAttribute("aria-labelledby")),
          };
        }),
      };
    });

    return {
      documentTitle: document.title || "",
      documentLanguage: document.documentElement.getAttribute("lang") || "",
      headings,
      landmarks,
      links,
      buttons,
      images,
      forms,
    };
  },

  // Shows (or re-focuses) the guided keyboard-review overlay in the page. The user
  // drives the test themselves — this never synthesizes clicks or keystrokes, submits
  // forms, or changes page settings. Results are posted to the extension via
  // chrome.runtime.sendMessage from inside the overlay's own script, independent of
  // whether the popup stays open.
  showKeyboardOverlay: function (pageUrl, pageTitle) {
    const PANEL_ID = "accesscheck-by-judesk-keyboard-panel";
    const existing = document.getElementById(PANEL_ID);
    if (existing) {
      existing.style.display = "block";
      return { shown: true };
    }

    const checkpoints = [
      "Tab moves focus through all interactive elements in a meaningful order",
      "Shift+Tab moves focus backward correctly",
      "Focus indicator is clearly visible at every stop",
      "Enter / Space activates buttons and links as expected",
      "Menus, dropdowns and custom widgets are operable with arrow keys",
      "Dialogs trap focus and can be closed with Escape",
      "Forms can be completed and submitted using the keyboard alone",
      "No keyboard trap prevents moving away from any element",
    ];

    const panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", "AccessCheck by Judesk — Guided keyboard review");
    Object.assign(panel.style, {
      position: "fixed",
      right: "16px",
      bottom: "16px",
      width: "340px",
      maxHeight: "70vh",
      overflowY: "auto",
      background: "#0B1F33",
      color: "#F5F7FA",
      border: "2px solid #2B6CB0",
      borderRadius: "10px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
      zIndex: "2147483647",
      fontFamily: "Segoe UI, Arial, sans-serif",
      fontSize: "13px",
      padding: "14px",
    });

    const state = checkpoints.map((label) => ({ label, outcome: "not-tested", note: "" }));

    function render() {
      panel.innerHTML = "";
      const header = document.createElement("div");
      header.style.display = "flex";
      header.style.justifyContent = "space-between";
      header.style.alignItems = "center";
      header.style.marginBottom = "8px";

      const title = document.createElement("strong");
      title.textContent = "Guided keyboard review";
      title.style.fontSize = "14px";

      const closeBtn = document.createElement("button");
      closeBtn.textContent = "✕";
      closeBtn.setAttribute("aria-label", "Hide keyboard review panel");
      Object.assign(closeBtn.style, {
        background: "transparent",
        color: "#F5F7FA",
        border: "1px solid #4A7FB5",
        borderRadius: "4px",
        cursor: "pointer",
        padding: "2px 8px",
      });
      closeBtn.onclick = () => {
        panel.style.display = "none";
      };

      header.appendChild(title);
      header.appendChild(closeBtn);
      panel.appendChild(header);

      const instructions = document.createElement("p");
      instructions.style.margin = "0 0 10px 0";
      instructions.style.lineHeight = "1.4";
      instructions.textContent =
        "Use Tab, Shift+Tab, Enter, Space and the arrow keys to test this page yourself. Mark each checkpoint below.";
      panel.appendChild(instructions);

      state.forEach((item, idx) => {
        const row = document.createElement("div");
        row.style.borderTop = "1px solid #1E3A5F";
        row.style.padding = "8px 0";

        const label = document.createElement("div");
        label.textContent = item.label;
        label.style.marginBottom = "6px";
        row.appendChild(label);

        const btnRow = document.createElement("div");
        btnRow.style.display = "flex";
        btnRow.style.gap = "6px";
        btnRow.style.marginBottom = "6px";

        ["pass", "issue-found", "not-tested"].forEach((outcome) => {
          const labelText = outcome === "pass" ? "Pass" : outcome === "issue-found" ? "Issue found" : "Not tested";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = labelText;
          btn.setAttribute("aria-pressed", String(item.outcome === outcome));
          Object.assign(btn.style, {
            flex: "1",
            fontSize: "12px",
            padding: "4px 2px",
            borderRadius: "4px",
            cursor: "pointer",
            border: "1px solid #4A7FB5",
            background: item.outcome === outcome ? "#2B6CB0" : "transparent",
            color: "#F5F7FA",
          });
          btn.onclick = () => {
            item.outcome = outcome;
            render();
          };
          btnRow.appendChild(btn);
        });
        row.appendChild(btnRow);

        const noteInput = document.createElement("input");
        noteInput.type = "text";
        noteInput.placeholder = "Optional note";
        noteInput.value = item.note;
        noteInput.setAttribute("aria-label", `Note for: ${item.label}`);
        Object.assign(noteInput.style, {
          width: "100%",
          boxSizing: "border-box",
          padding: "4px 6px",
          borderRadius: "4px",
          border: "1px solid #4A7FB5",
          background: "#102A43",
          color: "#F5F7FA",
        });
        noteInput.oninput = (e) => {
          item.note = e.target.value;
        };
        row.appendChild(noteInput);

        panel.appendChild(row);
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.textContent = "Save guided review to history";
      Object.assign(saveBtn.style, {
        width: "100%",
        marginTop: "10px",
        padding: "8px",
        borderRadius: "6px",
        border: "none",
        background: "#2B9D7A",
        color: "#06281F",
        fontWeight: "600",
        cursor: "pointer",
      });
      saveBtn.onclick = () => {
        chrome.runtime.sendMessage({
          type: "SAVE_KEYBOARD_REVIEW",
          payload: {
            pageUrl,
            pageTitle,
            checkpoints: state.map((s) => ({ label: s.label, outcome: s.outcome, note: s.note })),
            recordedAt: new Date().toISOString(),
          },
        });
        saveBtn.textContent = "Saved ✓";
        setTimeout(() => {
          saveBtn.textContent = "Save guided review to history";
        }, 1500);
      };
      panel.appendChild(saveBtn);
    }

    render();
    document.documentElement.appendChild(panel);
    return { shown: true };
  },
};
