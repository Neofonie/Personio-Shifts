
let scripts = [];
let selectedId = null;
let settings = { autoRun: true };

const $ = id => document.getElementById(id);

const PERSONIO_URL =
  "https://neofonie-gmbh-1.app.personio.com/";

// =====================================
// VORBEREITETE BEISPIELSKRIPTE
// =====================================

function getDefaultScripts() {
  return [
    {
      id: "attendance-time-autofill",
      name: "Arbeitszeit automatisch übernehmen",
      enabled: false,
      path: "/attendance/",
      settings: {},
      code: `// Arbeitszeit-Automatik
// Übernimmt die Endzeit der vorherigen Zeile
// als Startzeit der neuen Zeile.

console.log("[Personio Toolbox] Arbeitszeit-Automatik geladen");

// Hier deinen Zeit-Automatik-Code einfügen.
`
    },
    {
      id: "project-autoselect",
      name: "Projekt automatisch auswählen",
      enabled: false,
      path: "/attendance/",
      settings: {},
      code: `// Projekt-Autoselektion

console.log("[Personio Toolbox] Projekt-Autoselektion geladen");

// Hier deinen Projekt-Picker-Code einfügen.
`
    },
    {
      id: "comment-filter",
      name: "Kommentar-Clipboard-Filter",
      enabled: false,
      path: "/attendance/",
      settings: {},
      code: `// Kommentar-Clipboard-Filter

console.log("[Personio Toolbox] Kommentar-Filter geladen");

// Beispiel:
// [PRD-11119] wird zu PRD-11119
`
    }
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
