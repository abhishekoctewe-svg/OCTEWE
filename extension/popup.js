let productData = null;

function setStatus(message) {
    const status = document.getElementById("status");

    if (status) {
        status.innerText = message;
    }
}

document.getElementById("openButton")?.addEventListener("click", async () => {
    try {
        await chrome.tabs.create({
            url: "https://supplier.meesho.com/"
        });

        setStatus("Opening Meesho seller panel...");
    } catch (error) {
        console.error("OCTEWE:", error);
        setStatus("Failed to open Meesho.");
    }
});

document.getElementById("readButton")?.addEventListener("click", async () => {
    try {
        const tabs = await chrome.tabs.query({
            active: true,
            currentWindow: true
        });

        const tab = tabs[0];

        if (!tab?.id) {
            setStatus("No active tab found.");
            return;
        }

        setStatus("Reading product...");

        const response = await chrome.tabs.sendMessage(tab.id, {
            type: "READ_PRODUCT"
        });

        console.log("OCTEWE READ_PRODUCT RESPONSE:", response);

        if (!response?.success) {
            throw new Error(response?.error || "Failed to read product.");
        }

        productData = response.data || [];

        console.log("OCTEWE PRODUCT DATA RECEIVED:", productData);

        setStatus(
            `Found ${productData.length} editable fields.`
        );

    } catch (error) {
        console.error("OCTEWE READ ERROR:", error);
        setStatus(error.message || "Failed to read product.");
    }
});

document.getElementById("generateButton")?.addEventListener("click", async () => {
    if (!productData || productData.length === 0) {
        setStatus("Read product details first.");
        return;
    }

    try {
        setStatus("Generating catalog with Octewe AI...");

        const response = await chrome.runtime.sendMessage({
            type: "GENERATE_CATALOG",
            data: productData
        });

        if (!response?.success) {
            throw new Error(
                response?.error || "Catalog generation failed."
            );
        }

        console.log(
            "OCTEWE GENERATED CATALOG:",
            response.result
        );

        
const tabs = await chrome.tabs.query({
  active: true,
  currentWindow: true
});

const tab = tabs[0];

if (!tab?.id) {
  throw new Error("No active Meesho tab found.");
}

const fillResponse = await chrome.tabs.sendMessage(tab.id, {
  type: "FILL_PRODUCT",
  data: response.result
});

console.log("OCTEWE FILL RESPONSE:", fillResponse);
setStatus("Catalog generated successfully.");

    } catch (error) {
        console.error("OCTEWE AI ERROR:", error);

        setStatus(
            error.message || "Catalog generation failed."
        );
    }
});

chrome.runtime.onMessage.addListener((message) => {
    if (!message) return;

    if (message.type === "PRODUCT_DATA") {
        productData = message.data || [];

        console.log(
            "Product received:",
            productData
        );

        setStatus(
            `Found ${productData.length} editable fields.`
        );
    }
});
