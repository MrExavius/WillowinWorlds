/* WillowinWorlds Trust, Legal & Support Hub interactive controller.
   Strict CSP safe: uses DOM nodes and textContent only, with zero dynamic HTML parsing or network requests. */
(() => {
  const registry = window.WillowAppRegistry;
  if (!registry) return;

  const { studio, apps, flagshipApps, labApps, resolveApp } = registry;
  const body = document.body;
  const pageMode = body.dataset.trustPage || "policy";
  const pageLang = document.documentElement.lang || "en";
  const isRtl = document.documentElement.dir === "rtl";
  const dateFormatter = new Intl.DateTimeFormat(pageLang, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  });
  const enCountFormatter = new Intl.NumberFormat("en-US");

  let activeApp = resolveApp(new URLSearchParams(window.location.search).get("app"));
  let activeCategory = "all";
  let activeSearch = "";

  function safeReplaceUrl(updater) {
    try {
      const url = new URL(window.location.href);
      updater(url);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (error) {
      // Ignore under restricted origins such as file://.
    }
  }

  function populateAppSelect(select, includeAll) {
    if (!select) return;
    select.replaceChildren();
    if (includeAll) {
      const allOpt = document.createElement("option");
      allOpt.value = "all";
      allOpt.textContent = "All WillowinWorlds Games & Website";
      select.appendChild(allOpt);
    }
    const flagshipGroup = document.createElement("optgroup");
    flagshipGroup.label = "Flagship games";
    flagshipApps.forEach(app => {
      const opt = document.createElement("option");
      opt.value = app.id;
      opt.textContent = app.name;
      flagshipGroup.appendChild(opt);
    });
    select.appendChild(flagshipGroup);

    const labGroup = document.createElement("optgroup");
    labGroup.label = "Lab prototypes (unreleased)";
    labApps.forEach(app => {
      const opt = document.createElement("option");
      opt.value = app.id;
      opt.textContent = app.name;
      labGroup.appendChild(opt);
    });
    select.appendChild(labGroup);
  }

  function getAppIconSrc(app) {
    const isLight = body.getAttribute("data-theme") === "light";
    return isLight && app.iconLight ? app.iconLight : app.icon;
  }

  function updateCrossPageLinks(app) {
    document.querySelectorAll("a[data-keep-app]").forEach(link => {
      const baseHref = link.dataset.baseHref || link.getAttribute("href") || "";
      if (!link.dataset.baseHref) link.dataset.baseHref = baseHref;
      if (!baseHref || /^(?:mailto:|tel:|https?:|javascript:|data:|\/\/|#)/i.test(baseHref)) return;

      const hashIndex = baseHref.indexOf("#");
      const hashPart = hashIndex >= 0 ? baseHref.slice(hashIndex) : "";
      const beforeHash = hashIndex >= 0 ? baseHref.slice(0, hashIndex) : baseHref;
      const queryIndex = beforeHash.indexOf("?");
      const pathPart = queryIndex >= 0 ? beforeHash.slice(0, queryIndex) : beforeHash;
      const params = new URLSearchParams(queryIndex >= 0 ? beforeHash.slice(queryIndex + 1) : "");

      if (app.id === "all") {
        params.delete("app");
      } else {
        params.set("app", app.id);
      }

      const qs = params.toString();
      link.setAttribute("href", `${pathPart}${qs ? `?${qs}` : ""}${hashPart}`);
    });
  }

  function renderAppCapabilities(app) {
    const list = document.querySelector("[data-app-capabilities]");
    if (!list) return;
    const rows = [
      ["Platforms", app.platforms],
      ["Accounts", app.features.accounts],
      ["Cloud save", app.features.cloudSave],
      ["Advertising", app.features.advertising],
      ["In-app purchases", app.features.iap],
      ["Account deletion", app.features.accountDeletion]
    ];
    list.replaceChildren();
    rows.forEach(([label, value]) => {
      const wrapper = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      wrapper.append(dt, dd);
      list.appendChild(wrapper);
    });
  }

  function applyAppScope(nextApp, options = {}) {
    activeApp = nextApp || apps[0];
    body.dataset.appAccent = activeApp.accent;

    const barSelect = document.querySelector("[data-app-select]");
    if (barSelect && barSelect.value !== activeApp.id) {
      barSelect.value = activeApp.id;
    }

    document.querySelectorAll("[data-app-chip]").forEach(chip => {
      const isSelected = chip.dataset.appChip === activeApp.id;
      chip.setAttribute("aria-pressed", String(isSelected));
    });

    const icon = document.querySelector("[data-app-icon]");
    if (icon) {
      icon.src = getAppIconSrc(activeApp);
      icon.alt = `${activeApp.name} icon`;
    }

    const nameEl = document.querySelector("[data-app-name]");
    if (nameEl) nameEl.textContent = activeApp.name;

    const pkgEl = document.querySelector("[data-app-package]");
    if (pkgEl) {
      pkgEl.textContent = activeApp.packageName;
      pkgEl.dir = activeApp.packageName.includes("willowinworlds") ? "ltr" : "auto";
    }

    const statusEl = document.querySelector("[data-app-status]");
    if (statusEl) {
      statusEl.textContent = activeApp.status;
      statusEl.className = `trust-pill trust-pill--${activeApp.statusTone || "live"}`;
    }

    const summaryEl = document.querySelector("[data-app-summary]");
    if (summaryEl) {
      if (pageMode === "deletion") {
        summaryEl.textContent = activeApp.deletionSummary;
      } else if (pageMode === "beta") {
        summaryEl.textContent = activeApp.betaSummary;
      } else {
        summaryEl.textContent = activeApp.privacySummary;
      }
    }

    const pageLink = document.querySelector("[data-app-page-link]");
    if (pageLink) {
      pageLink.setAttribute("href", activeApp.pageUrl);
      pageLink.textContent = activeApp.id === "all" ? "Open Studio home" : `Open ${activeApp.shortName} page`;
    }

    renderAppCapabilities(activeApp);
    updateCrossPageLinks(activeApp);

    document.querySelectorAll("[data-sync-app-field]").forEach(field => {
      if (activeApp.id === "all") {
        if (field.querySelector('option[value="all"]')) field.value = "all";
      } else if (field.querySelector(`option[value="${activeApp.id}"]`)) {
        field.value = activeApp.id;
      }
      syncFormAppLabels(field.closest("form"));
    });

    if (options.syncUrl !== false) {
      safeReplaceUrl(url => {
        if (activeApp.id === "all") url.searchParams.delete("app");
        else url.searchParams.set("app", activeApp.id);
      });
    }

    if (options.announce) {
      const announce = document.querySelector("[data-app-announce]");
      if (announce) {
        announce.textContent = `Showing details for ${activeApp.name}.`;
      }
    }

    applyItemFilters();
  }

  function applyItemFilters() {
    document.querySelectorAll("[data-filter-container]").forEach(container => {
      const items = [...container.querySelectorAll("[data-filter-item]")];
      if (!items.length) return;

      const query = activeSearch.trim().toLowerCase();
      let visibleCount = 0;

      items.forEach(item => {
        const itemApps = (item.dataset.apps || "all").split(/\s+/).filter(Boolean);
        const itemCats = (item.dataset.categories || "all").split(/\s+/).filter(Boolean);

        const matchesApp = activeApp.id === "all" || itemApps.includes("all") || itemApps.includes(activeApp.id);
        const matchesCat = activeCategory === "all" || itemCats.includes("all") || itemCats.includes(activeCategory);
        const matchesQuery = !query || (item.textContent || "").toLowerCase().includes(query);

        const visible = matchesApp && matchesCat && matchesQuery;
        item.hidden = !visible;
        if (visible) visibleCount += 1;
      });

      const countTarget = container.querySelector("[data-filter-count]");
      if (countTarget) {
        const unitSingular = container.dataset.unitSingular || "entry";
        const unitPlural = container.dataset.unitPlural || "entries";
        const unit = visibleCount === 1 ? unitSingular : unitPlural;
        const scopeLabel = activeApp.id === "all" ? "all games" : activeApp.name;
        countTarget.textContent = `Showing ${enCountFormatter.format(visibleCount)} ${unit} for ${scopeLabel}.`;
      }

      const emptyTarget = container.querySelector("[data-filter-empty]");
      if (emptyTarget) {
        emptyTarget.hidden = visibleCount > 0;
      }
    });
  }

  function syncFormAppLabels(form) {
    if (!form) return;
    const appField = form.querySelector('select[name="app"]');
    if (!appField) return;
    const selected = resolveApp(appField.value);
    form.querySelectorAll("[data-selected-app-label]").forEach(el => {
      el.textContent = selected.name;
    });
  }

  function initAppBar() {
    const select = document.querySelector("[data-app-select]");
    if (select) {
      populateAppSelect(select, true);
      select.addEventListener("change", () => {
        applyAppScope(resolveApp(select.value), { announce: true });
      });
    }

    document.querySelectorAll("[data-app-chip]").forEach(chip => {
      chip.addEventListener("click", () => {
        applyAppScope(resolveApp(chip.dataset.appChip), { announce: true });
      });
    });

    document.querySelectorAll("select[data-app-form-select]").forEach(formSelect => {
      const includeAll = formSelect.dataset.includeAll !== "false";
      populateAppSelect(formSelect, includeAll);
      if (activeApp.id !== "all" && formSelect.querySelector(`option[value="${activeApp.id}"]`)) {
        formSelect.value = activeApp.id;
      } else if (!includeAll && formSelect.querySelector('option[value="natureseed"]')) {
        formSelect.value = "natureseed";
      }
    });

    const themeToggle = document.getElementById("themeToggle");
    if (themeToggle) {
      themeToggle.addEventListener("click", () => {
        window.requestAnimationFrame(() => {
          const icon = document.querySelector("[data-app-icon]");
          if (icon) icon.src = getAppIconSrc(activeApp);
        });
      });
    }

    applyAppScope(activeApp, { syncUrl: false, announce: false });
  }

  function initTabs() {
    document.querySelectorAll("[data-trust-tabs]").forEach(group => {
      const tabs = [...group.querySelectorAll('[role="tab"]')];
      const panels = tabs
        .map(tab => document.getElementById(tab.getAttribute("aria-controls")))
        .filter(Boolean);
      if (!tabs.length) return;

      function activateTab(targetTab, options = {}) {
        tabs.forEach((tab, index) => {
          const selected = tab === targetTab;
          tab.setAttribute("aria-selected", String(selected));
          tab.tabIndex = selected ? 0 : -1;
          if (panels[index]) panels[index].hidden = !selected;
        });

        if (options.focus) targetTab.focus();
        if (options.syncUrl && targetTab.dataset.tabKey) {
          safeReplaceUrl(url => {
            url.searchParams.set("topic", targetTab.dataset.tabKey);
          });
        }
      }

      tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activateTab(tab, { syncUrl: true }));
        tab.addEventListener("keydown", event => {
          const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
          const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";
          let nextIndex = -1;
          if (event.key === nextKey) nextIndex = (index + 1) % tabs.length;
          else if (event.key === prevKey) nextIndex = (index - 1 + tabs.length) % tabs.length;
          else if (event.key === "Home") nextIndex = 0;
          else if (event.key === "End") nextIndex = tabs.length - 1;
          if (nextIndex >= 0) {
            event.preventDefault();
            activateTab(tabs[nextIndex], { focus: true, syncUrl: true });
          }
        });
      });

      const params = new URLSearchParams(window.location.search);
      const requestedTopic = (params.get("topic") || "").trim().toLowerCase();
      const hashKey = window.location.hash.replace(/^#/, "").trim().toLowerCase();
      const initialTab = tabs.find(tab => {
        const key = (tab.dataset.tabKey || "").toLowerCase();
        const hashes = (tab.dataset.tabHashes || "").toLowerCase().split(/\s+/).filter(Boolean);
        return (requestedTopic && key === requestedTopic) || (hashKey && (key === hashKey || hashes.includes(hashKey)));
      }) || tabs[0];

      activateTab(initialTab, { syncUrl: false });

      function activateHashTab() {
        const currentHash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
        const matchIndex = tabs.findIndex(tab => {
          const key = (tab.dataset.tabKey || "").toLowerCase();
          const hashes = (tab.dataset.tabHashes || "").toLowerCase().split(/\s+/).filter(Boolean);
          return key === currentHash || hashes.includes(currentHash);
        });
        if (matchIndex >= 0) {
          activateTab(tabs[matchIndex], { syncUrl: false });
          const targetSection = group.closest("section") || panels[matchIndex];
          if (targetSection) targetSection.scrollIntoView({ behavior: "auto", block: "start" });
          tabs[matchIndex].focus({ preventScroll: true });
          return true;
        }
        return false;
      }

      window.addEventListener("hashchange", activateHashTab);
      document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener("click", event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          if (link.hash === window.location.hash && activateHashTab()) event.preventDefault();
        });
      });
    });
  }

  function initForms() {
    document.querySelectorAll("form[data-trust-form]").forEach(form => {
      const formKey = form.dataset.trustForm;
      const draftKey = `willow-trust-draft-${formKey}`;
      const subjectPrefix = form.dataset.subjectPrefix || "[WillowinWorlds]";
      const statusEl = form.querySelector("[data-form-status]");
      const draftStatusEl = form.querySelector("[data-draft-status]");
      const clearBtn = form.querySelector("[data-clear-draft]");
      const copyBtn = form.querySelector("[data-copy-draft]");
      let saveTimer = 0;

      function setStatus(message, isError = false) {
        if (!statusEl) return;
        statusEl.textContent = message;
        statusEl.classList.toggle("is-error", Boolean(isError));
      }

      function setDraftStatus(message) {
        if (draftStatusEl) draftStatusEl.textContent = message;
      }

      function fieldErrorEl(field) {
        if (!field.id) return null;
        return form.querySelector(`[data-error-for="${field.id}"]`);
      }

      function clearFieldError(field) {
        field.removeAttribute("aria-invalid");
        const err = fieldErrorEl(field);
        if (err) {
          err.textContent = "";
          err.hidden = true;
          if (err.id) {
            const current = (field.getAttribute("aria-describedby") || "").split(/\s+/).filter(token => token && token !== err.id);
            if (current.length) field.setAttribute("aria-describedby", current.join(" "));
            else field.removeAttribute("aria-describedby");
          }
        }
      }

      function setFieldError(field, message) {
        field.setAttribute("aria-invalid", "true");
        const err = fieldErrorEl(field);
        if (err) {
          if (!err.id && field.id) err.id = `${field.id}-error`;
          err.textContent = message;
          err.hidden = false;
          if (err.id) {
            const current = (field.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
            if (!current.includes(err.id)) current.push(err.id);
            field.setAttribute("aria-describedby", current.join(" "));
          }
        }
      }

      function validateForm() {
        const controls = [...form.querySelectorAll("input, select, textarea")];
        let firstInvalid = null;

        controls.forEach(field => {
          clearFieldError(field);
          if (field.disabled || field.type === "hidden") return;

          if (field.type === "checkbox") {
            if (field.required && !field.checked) {
              setFieldError(field, field.dataset.errorMessage || "Please confirm this checkbox before continuing.");
              if (!firstInvalid) firstInvalid = field;
            }
            return;
          }

          const value = String(field.value || "").trim();
          if (field.required && !value) {
            setFieldError(field, field.dataset.errorMessage || "This field is required.");
            if (!firstInvalid) firstInvalid = field;
            return;
          }

          if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            setFieldError(field, "Enter a valid email address such as name@example.com.");
            if (!firstInvalid) firstInvalid = field;
          }
        });

        if (firstInvalid) {
          setStatus("Fix the highlighted fields before preparing your email.", true);
          firstInvalid.focus();
          return false;
        }
        return true;
      }

      function buildDraftPayload() {
        const lines = [];
        let chosenApp = activeApp;
        let summaryTopic = form.dataset.defaultTopic || "Request";

        [...form.elements].forEach(el => {
          if (!el.name || el.disabled) return;
          if (el.type === "checkbox") {
            if (el.checked) lines.push(`${el.dataset.label || el.name}: Confirmed`);
            return;
          }
          const value = String(el.value || "").trim();
          if (!value) return;

          if (el.name === "app") {
            chosenApp = resolveApp(value);
            lines.push(`App: ${chosenApp.name}`);
            lines.push(`Package / Scope: ${chosenApp.packageName}`);
            return;
          }
          if (el.dataset.summaryPart === "true") {
            summaryTopic = value;
          }
          const label = el.dataset.label || form.querySelector(`label[for="${el.id}"]`)?.textContent?.trim() || el.name;
          lines.push(`${label}: ${value}`);
        });

        lines.push(`Submitted from: ${window.location.pathname}${window.location.search}`);
        const subject = `${subjectPrefix} ${chosenApp.shortName} — ${summaryTopic}`;
        const bodyText = lines.join("\n");
        const plainText = `To: ${studio.contactEmail}\nSubject: ${subject}\n\n${bodyText}`;
        const baseMailto = `mailto:${studio.contactEmail}?subject=${encodeURIComponent(subject)}&body=`;
        let encodedBody = encodeURIComponent(bodyText);
        let truncated = false;
        const maxMailtoLength = 1900;
        if (baseMailto.length + encodedBody.length > maxMailtoLength) {
          const suffix = "\n\n[Truncated for email-link length limit — use Copy button on the page for the full message.]";
          const allowed = Math.max(120, maxMailtoLength - baseMailto.length - encodeURIComponent(suffix).length);
          let cut = Array.from(bodyText);
          while (cut.length > 40 && encodeURIComponent(cut.join("")).length > allowed) {
            cut = cut.slice(0, Math.floor(cut.length * 0.85));
          }
          encodedBody = encodeURIComponent(cut.join("") + suffix);
          truncated = true;
        }
        return { href: baseMailto + encodedBody, plainText, subject, truncated };
      }

      function persistDraft() {
        window.clearTimeout(saveTimer);
        saveTimer = 0;
        const data = {};
        let hasContent = false;
        [...form.elements].forEach(el => {
          if (!el.name || el.type === "checkbox") return;
          const value = String(el.value || "");
          data[el.name] = value.slice(0, 2000);
          if (el.tagName !== "SELECT" && value.trim()) hasContent = true;
        });

        try {
          if (hasContent) {
            sessionStorage.setItem(draftKey, JSON.stringify(data));
            setDraftStatus("Draft saved in this browser tab.");
          } else {
            sessionStorage.removeItem(draftKey);
            setDraftStatus("Draft stays in this browser tab only.");
          }
        } catch (error) {
          setDraftStatus("Draft is available until you leave this page.");
        }
      }

      function restoreDraft() {
        try {
          const raw = sessionStorage.getItem(draftKey);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== "object") return;
          let restoredAny = false;
          Object.entries(parsed).forEach(([name, val]) => {
            const el = form.elements.namedItem(name);
            if (!el || typeof val !== "string" || el.type === "checkbox") return;
            if (name === "app" && activeApp.id !== "all") return;
            if (el.tagName === "SELECT" && ![...el.options].some(opt => opt.value === val)) return;
            el.value = val;
            if (el.tagName !== "SELECT" && val.trim()) restoredAny = true;
          });
          if (restoredAny) setDraftStatus("Restored draft from this browser tab.");
        } catch (error) {
          // Ignore unreadable storage.
        }
      }

      form.addEventListener("input", event => {
        if (event.target && event.target.hasAttribute("aria-invalid")) {
          clearFieldError(event.target);
        }
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(persistDraft, 220);
      });

      form.addEventListener("change", event => {
        if (event.target && event.target.hasAttribute("aria-invalid")) {
          clearFieldError(event.target);
        }
        if (event.target && event.target.name === "app") {
          syncFormAppLabels(form);
        }
        persistDraft();
      });

      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          window.clearTimeout(saveTimer);
          saveTimer = 0;
          form.reset();
          form.querySelectorAll("[aria-invalid]").forEach(clearFieldError);
          if (activeApp.id !== "all") {
            const appField = form.querySelector("[data-sync-app-field]");
            if (appField && appField.querySelector(`option[value="${activeApp.id}"]`)) {
              appField.value = activeApp.id;
            }
          }
          syncFormAppLabels(form);
          try {
            sessionStorage.removeItem(draftKey);
          } catch (error) {
            // Ignore storage restrictions.
          }
          setDraftStatus("Draft cleared from this browser tab.");
          setStatus("Form cleared.");
        });
      }

      window.addEventListener("pagehide", () => {
        if (saveTimer) persistDraft();
      });

      form.addEventListener("submit", event => {
        event.preventDefault();
        if (!validateForm()) return;
        const payload = buildDraftPayload();
        setStatus(
          payload.truncated
            ? `Opening email draft to ${studio.contactEmail}… The message was shortened for email-link limits; use the Copy button for the full text.`
            : `Opening email draft to ${studio.contactEmail}… Nothing is sent until you send it in your email app.`
        );
        const handoff = document.createElement("a");
        handoff.href = payload.href;
        handoff.click();
      });

      if (copyBtn) {
        copyBtn.addEventListener("click", async () => {
          if (!validateForm()) return;
          const payload = buildDraftPayload();
          try {
            await navigator.clipboard.writeText(payload.plainText);
            setStatus(`Copied structured request for ${studio.contactEmail} to your clipboard.`);
          } catch (error) {
            setStatus(`Clipboard access was blocked. Use the Prepare email button or email ${studio.contactEmail} directly.`, true);
          }
        });
      }

      restoreDraft();
      syncFormAppLabels(form);
    });
  }

  function initFilterControls() {
    const searchInput = document.querySelector("[data-trust-search]");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        activeSearch = searchInput.value || "";
        applyItemFilters();
      });
    }

    document.querySelectorAll("[data-trust-category]").forEach(button => {
      button.addEventListener("click", () => {
        activeCategory = button.dataset.trustCategory || "all";
        document.querySelectorAll("[data-trust-category]").forEach(candidate => {
          candidate.setAttribute("aria-pressed", String(candidate === button));
        });
        applyItemFilters();
      });
    });

    document.querySelectorAll("[data-reset-filters]").forEach(button => {
      button.addEventListener("click", () => {
        activeCategory = "all";
        activeSearch = "";
        if (searchInput) searchInput.value = "";
        document.querySelectorAll("[data-trust-category]").forEach(candidate => {
          candidate.setAttribute("aria-pressed", String(candidate.dataset.trustCategory === "all"));
        });
        applyAppScope(apps[0], { announce: true });
      });
    });

    applyItemFilters();
  }

  function initLocalStorageControls() {
    const summaryEl = document.querySelector("[data-local-storage-summary]");
    const clearBtn = document.querySelector("[data-clear-local-data]");
    const statusEl = document.querySelector("[data-local-storage-status]");
    if (!summaryEl && !clearBtn) return;

    function inspectKeys() {
      const found = [];
      try {
        if (localStorage.getItem("willow-theme")) found.push("willow-theme (theme preference)");
      } catch (error) {
        // Ignore blocked localStorage.
      }
      try {
        for (let i = 0; i < sessionStorage.length; i += 1) {
          const key = sessionStorage.key(i);
          if (key && (key === "willow-contact-draft" || key.startsWith("willow-trust-draft-"))) {
            found.push(`${key} (same-tab draft)`);
          }
        }
      } catch (error) {
        // Ignore blocked sessionStorage.
      }
      return found;
    }

    function refreshSummary() {
      if (!summaryEl) return;
      const found = inspectKeys();
      summaryEl.textContent = found.length
        ? `Currently stored in this browser: ${found.join(", ")}.`
        : "No WillowinWorlds preferences or form drafts are currently stored in this browser.";
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        let removed = 0;
        try {
          if (localStorage.getItem("willow-theme") !== null) {
            localStorage.removeItem("willow-theme");
            removed += 1;
          }
        } catch (error) {
          // Ignore blocked localStorage.
        }
        try {
          const keysToRemove = [];
          for (let i = 0; i < sessionStorage.length; i += 1) {
            const key = sessionStorage.key(i);
            if (key && (key === "willow-contact-draft" || key.startsWith("willow-trust-draft-"))) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach(key => {
            sessionStorage.removeItem(key);
            removed += 1;
          });
        } catch (error) {
          // Ignore blocked sessionStorage.
        }
        document.querySelectorAll("form[data-trust-form] [data-clear-draft]").forEach(button => button.click());
        refreshSummary();
        if (statusEl) {
          statusEl.textContent = removed > 0
            ? `Cleared ${enCountFormatter.format(removed)} local browser item${removed === 1 ? "" : "s"}.`
            : "Nothing was stored to clear.";
        }
      });
    }

    refreshSummary();
  }

  function initDates() {
    document.querySelectorAll("time[data-format-date][datetime]").forEach(el => {
      const iso = el.getAttribute("datetime") || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
      const parsed = new Date(`${iso}T00:00:00Z`);
      if (!Number.isNaN(parsed.getTime())) {
        el.textContent = dateFormatter.format(parsed);
      }
    });
  }

  function initTocHighlight() {
    const tocLinks = [...document.querySelectorAll(".trust-toc a[href^='#']")];
    if (!tocLinks.length || !("IntersectionObserver" in window)) return;

    const sectionMap = new Map();
    tocLinks.forEach(link => {
      const id = link.getAttribute("href").slice(1);
      const section = document.getElementById(id);
      if (section) sectionMap.set(section, link);
    });
    if (!sectionMap.size) return;

    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      const activeLink = sectionMap.get(visible.target);
      tocLinks.forEach(link => link.classList.toggle("is-current", link === activeLink));
    }, { rootMargin: "-90px 0px -60% 0px", threshold: 0.01 });

    sectionMap.forEach((_, section) => observer.observe(section));
  }

  function initActiveHubNavScroll() {
    const nav = document.querySelector(".trust-hub-nav");
    const active = nav?.querySelector('a[aria-current="page"]');
    if (!nav || !active) return;
    if (nav.scrollWidth > nav.clientWidth) {
      const offset = active.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      nav.scrollBy({ left: offset - (nav.clientWidth - active.offsetWidth) / 2, behavior: "instant" });
    }
  }

  initDates();
  initAppBar();
  initTabs();
  initForms();
  initFilterControls();
  initLocalStorageControls();
  initTocHighlight();
  initActiveHubNavScroll();
})();
