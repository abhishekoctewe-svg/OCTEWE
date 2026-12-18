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
