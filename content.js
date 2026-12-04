
const PREFIX = "[Personio Toolbox]";

async function getConfig() {
  return chrome.storage.local.get({
    scripts: [],
    settings: { autoRun: true }
  });
}

async function executeScript(script) {
  if (!script || typeof script.code !== "string") {
    return { ok: false, error: "Ungültiges Skript" };
  }

  const logs = [];
  const scriptConsole = {
    log: (...args) => {
      logs.push(args.map(String).join(" "));
      console.log(PREFIX, ...args);
    },
    warn: (...args) => {
      logs.push("WARN: " + args.map(String).join(" "));
      console.warn(PREFIX, ...args);
    },
    error: (...args) => {
      logs.push("ERROR: " + args.map(String).join(" "));
      console.error(PREFIX, ...args);
    }
  };

  try {
    // Skripte laufen in der isolierten Content-Script-Welt.
    // document und window ermöglichen DOM-Manipulationen.
    const run = new Function(
      "document",
      "window",
      "console",
      "settings",
      `"use strict";\n${script.code}`
    );

    run(
      document,
      window,
      scriptConsole,
      script.settings || {}
    );

    return { ok: true, logs };
  } catch (error) {
    console.error(PREFIX, error);
    return {
      ok: false,
      error: error.message,
      logs
    };
  }
}

function matchesPage(script) {
  return !script.path ||
    window.location.href.includes(script.path);
}

async function runEnabledScripts() {
  const config = await getConfig();

  if (!config.settings.autoRun) return;

  for (const script of config.scripts) {
    if (!script.enabled || !matchesPage(script)) continue;

    const result = await executeScript(script);

    console.log(
      PREFIX,
      script.name,
      result.ok ? "ausgeführt" : result.error
    );
  }
}

chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {
    if (message.type === "RUN_SCRIPT") {
      getConfig().then(async config => {
        const script = config.scripts.find(
          s => s.id === message.scriptId
        );

        if (!script) {
          sendResponse({
            ok: false,
            error: "Skript nicht gefunden"
          });
          return;
        }

        if (!matchesPage(script)) {
          sendResponse({
            ok: false,
            error: "URL-Bedingung nicht erfüllt"
          });
          return;
        }

        sendResponse(await executeScript(script));
      }).catch(error => {
        sendResponse({ ok: false, error: error.message });
      });

      return true;
    }
  }
);

runEnabledScripts();
