let scripts = [];
let selectedId = null;
let settings = { autoRun: true };

const $ = id => document.getElementById(id);

const PERSONIO_URL = "https://neofonie-gmbh-1.app.personio.com/";

// =====================================
// VORBEREITETE BEISPIELSKRIPTE
// =====================================

function getDefaultScripts() {
  return [
    {
      id: "empty-pause-remover",
      name: "Pause entfernen",
      enabled: true,
      path: "/attendance/employee",
      settings: {},
      code: String.raw`(() => {
  const ROW_SELECTOR = '[data-test-id="timeEntryRow"]';

  function hasValidTime(row) {
    const groups = [
      row.querySelector('[data-test-id$=".start"]'),
      row.querySelector('[data-test-id$=".end"]')
    ];

    if (groups.some(group => !group)) return false;

    return groups.every(group => {
      const segments = group.querySelectorAll(
        '[role="spinbutton"]'
      );

      if (segments.length < 2) return false;

      return Array.from(segments).every(segment => {
        const value = segment.textContent.trim();
        const isPlaceholder =
          segment.className.includes("placeholder");

        return !isPlaceholder && /^\d{1,2}$/.test(value);
      });
    });
  }

  function processRows() {
    document.querySelectorAll(ROW_SELECTOR).forEach(row => {
      const select = row.querySelector("select");
      const isPause = select?.value === "break";

      if (!isPause) {
        row.style.removeProperty("display");
        return;
      }

      if (!hasValidTime(row)) {
        row.style.setProperty("display", "none", "important");
      } else {
        row.style.removeProperty("display");
      }
    });
  }

  processRows();

  const observer = new MutationObserver(processRows);

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });

  console.log("[Personio Skript - Leere Pausen entfernen] Aktiviert");
})();
`
    },
    {
      id: "endtime-overtaker",
      name: "Endzeit mit übernehmen",
      enabled: true,
      path: "/attendance/employee",
      settings: {},
      code: String.raw`(() => {
  const KEY = "__attendanceTimeAutofill";

  if (window[KEY]?.destroy) {
    window[KEY].destroy();
  }

  const CONFIG = {
    enabled: true,
    selector: '[data-test-id^="periods."][data-test-id$=".start"]',
    rowSelector: '[data-test-id="timeEntryRow"]'
  };

  const processed = new WeakSet();

  const getSegments = (group) => ({
    hours: group.querySelector('[aria-label="Stunden"]'),
    minutes: group.querySelector('[aria-label="Minuten"]')
  });

  const getTime = (group) => {
    const { hours, minutes } = getSegments(group);
    if (!hours || !minutes) return null;

    const h = hours.textContent.trim();
    const m = minutes.textContent.trim();

    if (!/^\d{1,2}$/.test(h) || !/^\d{1,2}$/.test(m)) {
      return null;
    }

    const hour = Number(h);
    const minute = Number(m);

    if (hour > 23 || minute > 59) return null;

    return ${"`${String(hour).padStart(2, \"0\")}:${String(minute).padStart(2, \"0\")}`;"}
  };

  const getPreviousEnd = (row) => {
    const rows = [...document.querySelectorAll(CONFIG.rowSelector)];
    const index = rows.indexOf(row);

    for (let i = index - 1; i >= 0; i--) {
      const end = rows[i].querySelector('[data-test-id$=".end"]');
      const time = end && getTime(end);

      if (time && time !== "00:00") return time;
    }

    return null;
  };

  // Ein Segment gezielt ersetzen
  const setSegment = (element, value) => {
    if (!element) return false;

    element.focus();

    const selection = window.getSelection();
    const range = document.createRange();

    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);

    const inserted = document.execCommand(
      "insertText",
      false,
      value
    );

    return inserted;
  };

  const applyTime = (group, time) => {
    const [hour, minute] = time.split(":");
    const { hours, minutes } = getSegments(group);

    if (!hours || !minutes) return false;

    // Stunden und Minuten nacheinander setzen
    if (!setSegment(hours, hour)) return false;

    // React kurz Zeit zur Verarbeitung geben
    return new Promise((resolve) => {
      requestAnimationFrame(() => {
        if (!group.isConnected) {
          resolve(false);
          return;
        }

        const current = getSegments(group);

        if (!current.hours || !current.minutes) {
          resolve(false);
          return;
        }

        if (current.hours.textContent.trim().padStart(2, "0") !== hour) {
          resolve(false);
          return;
        }

        if (!setSegment(current.minutes, minute)) {
          resolve(false);
          return;
        }

        requestAnimationFrame(() => {
          resolve(getTime(group) === time);
        });
      });
    });
  };

  const onFocus = (event) => {
    if (!CONFIG.enabled) return;

    const group = event.target.closest(CONFIG.selector);
    if (!group) return;

    const row = group.closest(CONFIG.rowSelector);
    if (!row || processed.has(row)) return;

    if (getTime(group) !== "00:00") return;

    const previousTime = getPreviousEnd(row);
    if (!previousTime) return;

    processed.add(row);

    requestAnimationFrame(async () => {
      if (!CONFIG.enabled || !group.isConnected) return;
      if (getTime(group) !== "00:00") return;

      const success = await applyTime(group, previousTime);

      if (success) {
        console.log("[Zeit-Automatik] Übernommen:", previousTime);
      } else {
        console.warn("[Zeit-Automatik] Übernahme fehlgeschlagen:", previousTime);
        processed.delete(row);
      }
    });
  };

  document.addEventListener("focusin", onFocus, true);

  window[KEY] = {
    enable() {
      CONFIG.enabled = true;
    },
    disable() {
      CONFIG.enabled = false;
    },
    toggle() {
      CONFIG.enabled = !CONFIG.enabled;
      return CONFIG.enabled;
    },
    destroy() {
      document.removeEventListener("focusin", onFocus, true);
      delete window[KEY];
    },
    get enabled() {
      return CONFIG.enabled;
    }
  };

  console.log("[Personio Skript - Zeit-Automatische übernahme] Aktiviert");
  return window[KEY];
})();
`
    },
    {
      id: "time-cell-smaller",
      name: "Zeit Spalte kleiner",
      enabled: true,
      path: "/attendance/employee",
      settings: {},
      code: String.raw`(() => {
  // Spalten pixel für kleinere Bildschirme
  const COLUMN_WIDTH = 173;
  const CSS_VARIABLE = '--time-range-column-width';

  function applyWidth() {
    document.querySelectorAll('[role="treegrid"]').forEach(element => {
      element.style.setProperty(
        CSS_VARIABLE,
        ${"`${COLUMN_WIDTH}px`"}
      );
    });
  }

  applyWidth();

  const observer = new MutationObserver(applyWidth);

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.log(${"`[Personio Skript - Zeit Spaltenbreite] ${COLUMN_WIDTH}px`"});
})();
`
    },
    {
      id: "comment-input-fixed",
      name: "Kommentar Input feste Breite",
      enabled: true,
      path: "/attendance/employee",
      settings: {},
      code: String.raw`(() => {
  const KEY = "__personioCommentWidth";

  if (window[KEY]?.destroy) window[KEY].destroy();

  function applyWidth() {
    document
      .querySelectorAll('input[data-test-id$="-comment"]')
      .forEach(input => {
        const parent = input.parentElement;

        if (!parent) return;

        parent.style.setProperty("width", "300px", "important");
      });
  }

  applyWidth();

  const observer = new MutationObserver(applyWidth);

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  window[KEY] = {
    apply: applyWidth,
    destroy() {
      observer.disconnect();
      delete window[KEY];
    }
  };

  console.log("[Personio Skript - Kommentar Input] auf 300px gesetzt.");
})();`
    },
    {
      id: "project-auto-selector",
      name: "Projekt vorselektierer",
      enabled: false,
      path: "/attendance/employee",
      settings: {},
      code: String.raw`(() => {
  const KEY = "__projectAutoSelect";

  // Alte Instanz entfernen
  if (window[KEY]?.destroy) {
    window[KEY].destroy();
  }

  const CONFIG = {
	// Kompletten namen vom default Buchungspunkt hier angeben
    projectLabel: "Nemo - HUK Digitale Services: Entwicklung",
    picker: '[role="listbox"]',
    option: '[role="option"]',
    expandToggle: '[data-test-id="time-period-row-project-picker-expand-toggle"]',
    timeout: 5000
  };

  let running = false;
  let handledPicker = null;

  const normalize = text =>
    (text || "").trim().replace(/\s+/g, " ");

  const findOption = (container, label) =>
    [...container.querySelectorAll(CONFIG.option)].find(el =>
      normalize(el.getAttribute("aria-label") || el.textContent) === label
    );

  // Prüfen, ob bereits ein Projekt ausgewählt ist
  const hasSelection = picker =>
    !!picker.querySelector(
      '[role="option"][aria-selected="true"], [role="option"][data-state="checked"]'
    );

  const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

  async function selectProject(picker) {
    if (running || handledPicker === picker) return;
    if (!picker.isConnected) return;

    // WICHTIG: Vor jeder Aktion prüfen
    if (hasSelection(picker)) {
      handledPicker = picker;
      console.log("[Projekt-Automatik] Projekt bereits ausgewählt. Keine Aktion.");
      return;
    }

    running = true;
    const parts = CONFIG.projectLabel.split(":").map(normalize);

    try {
      if (parts.length > 1) {
        const parent = findOption(picker, parts[0]);

        if (!parent) {
          console.warn("Oberprojekt nicht gefunden:", parts[0]);
          return;
        }

        // Oberprojekt nur aufklappen, nicht auswählen
        const toggle = parent.querySelector(CONFIG.expandToggle);

        if (
          toggle &&
          parent.getAttribute("aria-expanded") !== "true"
        ) {
          toggle.click();
        }

        // Auf Unterprojekt warten
        const start = Date.now();
        let child = null;

        while (Date.now() - start < CONFIG.timeout) {
          if (!picker.isConnected) return;

          // Während des Wartens erneut prüfen
          if (hasSelection(picker)) {
            handledPicker = picker;
            console.log("[Projekt-Automatik] Auswahl erkannt. Abbruch.");
            return;
          }

          child = findOption(picker, parts[1]);
          if (child) break;

          await sleep(100);
        }

        if (!child) {
          console.warn("Unterprojekt nicht gefunden:", parts[1]);
          return;
        }

        // Vor dem Klick nochmals prüfen
        if (hasSelection(picker)) {
          handledPicker = picker;
          return;
        }

        child.click();

      } else {
        const option = findOption(picker, parts[0]);

        if (!option) {
          console.warn("Projekt nicht gefunden:", parts[0]);
          return;
        }

        if (hasSelection(picker)) {
          handledPicker = picker;
          return;
        }

        option.click();
      }

      handledPicker = picker;

      console.log(
        "[Projekt-Automatik] Projekt ausgewählt:",
        CONFIG.projectLabel
      );

    } finally {
      running = false;
    }
  }

  const observer = new MutationObserver(() => {
    const picker = document.querySelector(CONFIG.picker);

    if (picker && picker !== handledPicker) {
      selectProject(picker);
    }

    if (!picker) {
      handledPicker = null;
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      "aria-expanded",
      "aria-selected",
      "data-state"
    ]
  });

  window[KEY] = {
    destroy() {
      observer.disconnect();
      delete window[KEY];
      console.log("[Projekt-Automatik] Beendet.");
    }
  };

  console.log("[Personio Skript - Projekt-Automatik] Aktiviert");
})();
`
    },
    {
      id: "comment-filter",
      name: "Kommentarzeile filtern",
      enabled: false,
      path: "/attendance/employee",
      settings: {},
      code: String.raw`(() => {
  // alles filter was nicht PRD-12345 ist für einfacheres copy pasta
  const PRD_PATTERN = /\[?(PRD-\d+)\]?/gi;
  const INPUT_SELECTOR = 'input[placeholder="Kommentar hinzufügen"]';

  function filterText(text) {
    return [...text.matchAll(PRD_PATTERN)]
      .map(match => match[1])
      .join(' ');
  }

  document.addEventListener('paste', (event) => {
    const input = event.target.closest(INPUT_SELECTOR);
    if (!input) return;

    const clipboardText = event.clipboardData?.getData('text');
    if (!clipboardText) return;

    const filtered = filterText(clipboardText);

    event.preventDefault();

    if (!filtered) return;

    const start = input.selectionStart;
    const end = input.selectionEnd;
    const current = input.value;

    const newValue =
      current.slice(0, start) +
      filtered +
      current.slice(end);

    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    ).set;

    setter.call(input, newValue);

    input.dispatchEvent(new Event('input', {
      bubbles: true
    }));

    input.setSelectionRange(
      start + filtered.length,
      start + filtered.length
    );
  }, true);

  console.log('[Personio Skript - PRD-Kommentarfilter] Aktiviert');
})();
`
    },
  ];
}

// =====================================
// HTML-ELEMENTE PRÜFEN
// =====================================

function checkRequiredElements() {
  const requiredElements = [
    "autoRun",
    "scriptCount",
    "activeCount",
    "scriptList",
    "dashboardScripts",
    "scriptName",
    "scriptCode",
    "scriptSettings",
    "scriptPath",
    "scriptEnabled",
    "editorStatus",
    "scriptCountBadge",
    "newScript",
    "saveScript",
    "deleteScript",
    "runScript",
    "exportConfig",
    "importConfig",
    "importFile"
  ];

  const missing = requiredElements.filter(id => !$(id));

  if (missing.length) {
    console.error(
      "[Personio Toolbox] Fehlende HTML-Elemente:",
      missing
    );

    alert(
      "Fehlende HTML-Elemente:\n" + missing.join(", ")
    );

    return false;
  }

  return true;
}

// =====================================
// INITIALISIERUNG
// =====================================

async function init() {
  if (!checkRequiredElements()) return;

  try {
    const data = await chrome.storage.local.get({
      scripts: null,
      settings: { autoRun: true }
    });

    settings = data.settings || { autoRun: true };

    if (Array.isArray(data.scripts)) {
      scripts = data.scripts;
    } else {
      scripts = getDefaultScripts();

      await chrome.storage.local.set({
        scripts
      });
    }

    $("autoRun").checked = settings.autoRun;

    render();

    if (scripts.length) {
      selectScript(scripts[0].id);
    } else {
      newScript();
    }

    console.log("[Personio Toolbox] Oberfläche geladen");

  } catch (error) {
    console.error("Initialisierungsfehler:", error);

    alert("Fehler beim Laden: " + error.message);
  }
}

// =====================================
// DASHBOARD UND SKRIPTLISTE
// =====================================

function render() {
  $("scriptCount").textContent = scripts.length;
  $("scriptCountBadge").textContent = scripts.length;

  $("activeCount").textContent =
    scripts.filter(s => s.enabled).length;

  $("scriptList").replaceChildren();
  $("dashboardScripts").replaceChildren();

  scripts.forEach(script => {
    const item = document.createElement("button");

    item.type = "button";
    item.className = "script-item";
    item.dataset.id = script.id;

    item.textContent =
      `${script.enabled ? "🟢" : "⚪"} ${script.name}`;

    if (script.id === selectedId) {
      item.classList.add("selected");
    }

    item.addEventListener("click", () => {
      selectScript(script.id);
    });

    $("scriptList").appendChild(item);

    const row = document.createElement("div");
    row.className = "panel";

    const title = document.createElement("strong");
    title.textContent = script.name;

    const status = document.createElement("p");
    status.textContent =
      script.enabled ? "Aktiv" : "Inaktiv";

    row.append(title, status);
    $("dashboardScripts").appendChild(row);
  });
}

// =====================================
// SKRIPT AUSWÄHLEN
// =====================================

function selectScript(id) {
  const script = scripts.find(s => s.id === id);

  if (!script) return;

  selectedId = id;

  $("scriptName").value = script.name;
  $("scriptCode").value = script.code;

  $("scriptSettings").value =
    JSON.stringify(script.settings || {}, null, 2);

  $("scriptPath").value = script.path || "";
  $("scriptEnabled").checked = script.enabled;

  document.querySelectorAll(".script-item").forEach(item => {
    item.classList.toggle(
      "selected",
      item.dataset.id === id
    );
  });

  $("editorStatus").textContent =
    "Skript geladen: " + script.name;
}

// =====================================
// NEUES SKRIPT
// =====================================

function newScript() {
  selectedId = null;

  $("scriptName").value = "Neues Skript";

  $("scriptCode").value = `// Dein Personio DOM-Skript

console.log("Personio Toolbox geladen");

// Dein JavaScript-Code hier.
`;

  $("scriptSettings").value = "{}";
  $("scriptPath").value = "";
  $("scriptEnabled").checked = false;

  $("editorStatus").textContent =
    "Neues Skript erstellen";

  document.querySelectorAll(".script-item").forEach(item => {
    item.classList.remove("selected");
  });
}

// =====================================
// SKRIPT SPEICHERN
// =====================================

async function saveScript() {
  const name = $("scriptName").value.trim();

  if (!name) {
    alert("Bitte einen Skriptnamen eingeben.");
    return false;
  }

  let customSettings;

  try {
    customSettings = JSON.parse(
      $("scriptSettings").value
    );

    if (
      !customSettings ||
      typeof customSettings !== "object" ||
      Array.isArray(customSettings)
    ) {
      throw new Error("JSON muss ein Objekt sein.");
    }

  } catch (error) {
    alert("Ungültige Einstellungen: " + error.message);
    return false;
  }

  const script = {
    id: selectedId || crypto.randomUUID(),
    name,
    code: $("scriptCode").value,
    settings: customSettings,
    path: $("scriptPath").value.trim(),
    enabled: $("scriptEnabled").checked
  };

  const index = scripts.findIndex(
    s => s.id === script.id
  );

  if (index >= 0) {
    scripts[index] = script;
  } else {
    scripts.push(script);
  }

  selectedId = script.id;

  await chrome.storage.local.set({ scripts });

  render();
  selectScript(script.id);

  $("editorStatus").textContent =
    "Gespeichert ✓";

  return true;
}

// =====================================
// SKRIPT LÖSCHEN
// =====================================

async function deleteScript() {
  if (!selectedId) {
    alert("Kein Skript ausgewählt.");
    return;
  }

  if (!confirm("Skript wirklich löschen?")) return;

  scripts = scripts.filter(
    s => s.id !== selectedId
  );

  await chrome.storage.local.set({ scripts });

  render();

  if (scripts.length) {
    selectScript(scripts[0].id);
  } else {
    newScript();
  }

  $("editorStatus").textContent =
    "Skript gelöscht";
}

// =====================================
// PERSONIO TAB FINDEN
// =====================================

async function findPersonioTab() {
  const tabs = await chrome.tabs.query({
    url: PERSONIO_URL + "*"
  });

  if (!tabs.length) return null;

  const activeTab = tabs.find(tab => tab.active);

  return activeTab || tabs[0];
}

// =====================================
// SKRIPT AUSFÜHREN
// =====================================

async function runScript() {
  const saved = await saveScript();

  if (!saved || !selectedId) return;

  $("editorStatus").textContent =
    "Suche Personio-Tab ...";

  try {
    const tab = await findPersonioTab();

    if (!tab?.id) {
      $("editorStatus").textContent =
        "Kein Personio-Tab geöffnet.";
      return;
    }

    const script = scripts.find(
      s => s.id === selectedId
    );

    if (!script) return;

    $("editorStatus").textContent =
      "Skript wird ausgeführt ...";

    const result = await chrome.runtime.sendMessage({
      type: "RUN_SCRIPT",
      scriptId: selectedId,
      tabId: tab.id
    });

    if (!result) {
      throw new Error(
        "Keine Antwort vom Background Script."
      );
    }

    $("editorStatus").textContent = result.ok
      ? "Skript erfolgreich ausgeführt ✓"
      : "Fehler: " + result.error;

  } catch (error) {
    console.error(error);

    $("editorStatus").textContent =
      "Ausführungsfehler: " + error.message;
  }
}

// =====================================
// ALLGEMEINE EINSTELLUNGEN
// =====================================

async function saveSettings() {
  settings.autoRun = $("autoRun").checked;

  await chrome.storage.local.set({ settings });
}

// =====================================
// EXPORT
// =====================================

function exportConfig() {
  const data = JSON.stringify({
    scripts,
    settings
  }, null, 2);

  const blob = new Blob(
    [data],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "personio-toolbox-backup.json";

  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

// =====================================
// IMPORT
// =====================================

async function importConfig(file) {
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());

    if (
      !Array.isArray(data.scripts) ||
      !data.settings ||
      typeof data.settings.autoRun !== "boolean"
    ) {
      throw new Error("Ungültiges Backup.");
    }

    for (const script of data.scripts) {
      if (
        typeof script.id !== "string" ||
        typeof script.name !== "string" ||
        typeof script.code !== "string" ||
        typeof script.enabled !== "boolean"
      ) {
        throw new Error("Ungültiges Skript im Backup.");
      }
    }

    scripts = data.scripts;
    settings = data.settings;

    await chrome.storage.local.set({
      scripts,
      settings
    });

    $("autoRun").checked = settings.autoRun;

    render();

    if (scripts.length) {
      selectScript(scripts[0].id);
    } else {
      newScript();
    }

    alert("Import erfolgreich!");

  } catch (error) {
    alert("Import fehlgeschlagen: " + error.message);
  }
}

// =====================================
// NAVIGATION
// =====================================

document.querySelectorAll("[data-tab]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.remove("active");
    });

    document.querySelectorAll("[data-tab]").forEach(btn => {
      btn.classList.remove("active");
    });

    const target = $(button.dataset.tab);

    if (target) {
      target.classList.add("active");
      button.classList.add("active");
    }
  });
});

// =====================================
// EVENT LISTENER
// =====================================

$("newScript").addEventListener(
  "click",
  newScript
);

$("saveScript").addEventListener(
  "click",
  saveScript
);

$("deleteScript").addEventListener(
  "click",
  deleteScript
);

$("runScript").addEventListener(
  "click",
  runScript
);

$("autoRun").addEventListener(
  "change",
  saveSettings
);

$("exportConfig").addEventListener(
  "click",
  exportConfig
);

$("importConfig").addEventListener(
  "click",
  () => $("importFile").click()
);

$("importFile").addEventListener(
  "change",
  event => {
    importConfig(event.target.files[0]);
    event.target.value = "";
  }
);

// =====================================
// START
// =====================================

init();
