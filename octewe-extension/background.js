chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === "READ_PRODUCT") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];

      if (!tab || !tab.id) {
        sendResponse({
          success: false,
          error: "No active Meesho tab found."
        });
        return;
      }

      chrome.tabs.sendMessage(
        tab.id,
        { type: "READ_PRODUCT" },
        (response) => {
          if (chrome.runtime.lastError) {
            sendResponse({
              success: false,
              error: chrome.runtime.lastError.message
            });
            return;
          }

          sendResponse(response || { success: true });
        }
      );
    });

    return true;
  }

  if (message.type !== "GENERATE_CATALOG") return;

  fetch("http://localhost:3000/api/generate-catalog", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      product: message.data
    })
  })
    .then(async (response) => {
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || "Catalog generation failed");
      }

      return data;
    })
    .then((data) => {
      sendResponse({
        success: true,
        result: data.result
      });
    })
    .catch((error) => {
      console.error("OCTEWE AI ERROR:", error);

      sendResponse({
        success: false,
        error: error.message
      });
    });

  return true;
});
console.log("OCTEWE EXTENSION: background worker loaded");

chrome.runtime.onMessageExternal.addListener(
  (message, sender, sendResponse) => {
    console.log("OCTEWE: external message received", message);

    if (message?.type === "OCTEWE_CATALOG_JOB") {
      chrome.storage.local.set(
        {
          octeweCatalogJob: message.job,
          octeweJobStatus: "ready",
          octeweJobCreatedAt: Date.now()
        },
        async () => {
          try {
            const tabs = await chrome.tabs.query({
              url: "https://supplier.meesho.com/*"
            });

            for (const tab of tabs) {
              if (tab.id) {
                chrome.tabs.sendMessage(tab.id, {
                  type: "OCTEWE_START_DRAFT",
                  job: message.job
                }).catch(() => {});
              }
            }

            sendResponse({
              success: true,
              message: "Catalog job received by Octewe extension",
              count: message.job?.catalogs?.length || 0
            });
          } catch (error) {
            console.error("OCTEWE background error:", error);

            sendResponse({
              success: false,
              error: "Failed to start Meesho automation"
            });
          }
        }
      );

      return true;
    }

    if (message?.type === "OCTEWE_GET_STATUS") {
      chrome.storage.local.get(
        [
          "octeweCatalogJob",
          "octeweJobStatus",
          "octeweJobCreatedAt"
        ],
        (data) => {
          sendResponse({
            success: true,
            status: data.octeweJobStatus || "empty",
            job: data.octeweCatalogJob || null,
            createdAt: data.octeweJobCreatedAt || null
          });
        }
      );

      return true;
    }

    return false;
  }
);

chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {
    if (message?.type === "OCTEWE_GET_JOB") {
      chrome.storage.local.get(
        [
          "octeweCatalogJob",
          "octeweJobStatus",
          "octeweJobCreatedAt"
        ],
        (data) => {
          sendResponse({
            success: true,
            status: data.octeweJobStatus || "empty",
            job: data.octeweCatalogJob || null,
            createdAt: data.octeweJobCreatedAt || null
          });
        }
      );

      return true;
    }

    if (message?.type === "OCTEWE_SET_STATUS") {
      chrome.storage.local.set({
        octeweJobStatus: message.status
      });

      sendResponse({
        success: true
      });

      return true;
    }
  }
);


/* OCTEWE_DIAGNOSTIC_DOWNLOAD_HANDLER */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "OCTEWE_DOWNLOAD_DIAGNOSTIC") {
    return;
  }

  try {
    const json = JSON.stringify(message.payload, null, 2);

    const url =
      "data:application/json;charset=utf-8," +
      encodeURIComponent(json);

    chrome.downloads.download(
      {
        url,
        filename: "octewe-dom-diagnostic.json",
        saveAs: false,
        conflictAction: "overwrite"
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          console.error(
            "❌ OCTEWE DIAGNOSTIC DOWNLOAD ERROR:",
            chrome.runtime.lastError.message
          );
          sendResponse({
            ok: false,
            error: chrome.runtime.lastError.message
          });
          return;
        }

        console.log(
          "✅ OCTEWE DOM DIAGNOSTIC DOWNLOADED:",
          downloadId
        );

        sendResponse({
          ok: true,
          downloadId
        });
      }
    );
  } catch (error) {
    console.error(
      "❌ OCTEWE DIAGNOSTIC HANDLER ERROR:",
      error
    );

    sendResponse({
      ok: false,
      error: String(error)
    });
  }

  return true;
});
importScripts("shipping-bridge.js");
