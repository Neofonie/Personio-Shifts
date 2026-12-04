const PERSONIO_URL =
  "https://neofonie-gmbh-1.app.personio.com/";

const PREFIX = "pt_";

function buildCode(script) {
  return `
    (() => {
      const settings = ${JSON.stringify(script.settings || {})};
      const path = ${JSON.stringify(script.path || "")};

      if (path && !location.href.includes(path)) return;

      try {
        ${script.code}
      } catch (error) {
        console.error("[Personio Toolbox] ${script.name}", error);
      }
    })();
  `;
}

async function checkUserScriptsAPI() {
  try {
    if (!chrome.userScripts) {
      throw new Error(
        "User Scripts API nicht freigegeben."
      );
    }

    await chrome.userScripts.getScripts();
    return true;

  } catch (error) {
    console.error(
      "[Personio Toolbox] User Scripts nicht verfügbar:",
      error
    );

    return false;
  }
}

async function syncScripts() {
  if (!(await checkUserScriptsAPI())) {
    console.warn(
      "[Personio Toolbox] Bitte Allow User Scripts aktivieren."
    );
    return;
  }
	
  const config = await chrome.storage.local.get({
    scripts: [],
    settings: { autoRun: true }
  });

  // Alte Toolbox-Skripte entfernen
  const registered = await chrome.userScripts.getScripts();

  const oldScripts = registered
    .filter(script => script.id.startsWith(PREFIX))
    .map(script => script.id);

  if (oldScripts.length) {
    await chrome.userScripts.unregister({
      ids: oldScripts
    });
  }

  if (!config.settings.autoRun) return;

  const enabledScripts = config.scripts.filter(
    script => script.enabled && script.code.trim()
  );

  if (!enabledScripts.length) return;

  await chrome.userScripts.register(
    enabledScripts.map(script => ({
      id: PREFIX + script.id.replace(/-/g, "_"),
      matches: [PERSONIO_URL + "*"],
      js: [{
        code: buildCode(script)
      }],
      runAt: "document_idle",
      world: "USER_SCRIPT"
    }))
  );

  console.log(
    "[Personio Toolbox] Registriert:",
    enabledScripts.length
  );
}

// Bei Änderungen aktualisieren
chrome.storage.onChanged.addListener((changes, area) => {
  if (
    area === "local" &&
    (changes.scripts || changes.settings)
  ) {
    syncScripts().catch(console.error);
  }
});

// Beim Start wiederherstellen
chrome.runtime.onStartup.addListener(() => {
  syncScripts().catch(console.error);
});

chrome.runtime.onInstalled.addListener(() => {
  syncScripts().catch(console.error);
});

// Manuelle Ausführung aus dem Editor
chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {
    if (message.type !== "RUN_SCRIPT") return;

    (async () => {
      const tab = await chrome.tabs.get(message.tabId);

      if (!tab.url?.startsWith(PERSONIO_URL)) {
        throw new Error("Keine gültige Personio-Seite.");
      }

      const config = await chrome.storage.local.get({
        scripts: []
      });

      const script = config.scripts.find(
        item => item.id === message.scriptId
      );

      if (!script) {
        throw new Error("Skript nicht gefunden.");
      }

      const results = await chrome.userScripts.execute({
        target: {
          tabId: message.tabId
        },
        js: [{
          code: buildCode(script)
        }],
        world: "USER_SCRIPT",
        injectImmediately: true
      });

      sendResponse({
        ok: true,
        logs: results
      });
    })().catch(error => {
      sendResponse({
        ok: false,
        error: error.message
      });
    });

    return true;
  }
);
