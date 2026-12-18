document.getElementById("check").addEventListener("click", async () => {
  const status = document.getElementById("status");
  const result = document.getElementById("result");

  status.textContent = "Inspecting Meesho...";
  result.textContent = "";

  try {
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    const tab = tabs[0];

    if (!tab?.id || !tab?.url?.includes("supplier.meesho.com")) {
      status.textContent = "Open Meesho Supplier Panel first.";
      return;
    }

    console.log("OCTEWE TARGET TAB:", tab.id, tab.url);

    const execution = await chrome.scripting.executeScript({
      target: {
        tabId: tab.id,
      },

      func: () => {
        const inputs = [...document.querySelectorAll("input")].map(
          (el, index) => ({
            index,
            type: el.type,
            name: el.name,
            placeholder: el.placeholder,
            value: el.value,
          })
        );

        const textareas = [...document.querySelectorAll("textarea")].map(
          (el, index) => ({
            index,
            name: el.name,
            placeholder: el.placeholder,
            value: el.value,
          })
        );

        const buttons = [...document.querySelectorAll("button")].map(
          (el, index) => ({
            index,
            text: el.innerText?.trim() || "",
            ariaLabel: el.getAttribute("aria-label"),
            title: el.getAttribute("title"),
          })
        );

        return {
          page: {
            url: location.href,
            title: document.title,
            readyState: document.readyState,
            bodyLength: document.body?.innerText?.length || 0,
          },

          inputs,
          textareas,
          buttons,
        };
      },
    });

    const data = execution?.[0]?.result;

    console.log("OCTEWE DIRECT INSPECTION:", data);

    if (!data) {
      throw new Error("No inspection result returned.");
    }

    await chrome.storage.local.set({
      octeweLastInspection: data,
    });

    result.textContent = JSON.stringify(data, null, 2);

    status.textContent =
      `✅ Direct inspection: ${data.inputs.length} inputs, ` +
      `${data.textareas.length} textareas, ` +
      `${data.buttons.length} buttons`;

  } catch (error) {
    console.error("OCTEWE INSPECTION ERROR:", error);

    status.textContent = "❌ Direct inspection failed.";
    result.textContent = String(error);
  }
});
