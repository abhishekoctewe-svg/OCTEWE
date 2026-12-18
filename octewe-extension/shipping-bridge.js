/*
 * OCTEWE SHIPPING OPTIMIZER BRIDGE
 * Independent of catalog automation.
 */

// Fail closed until marketplace permission is confirmed.
const OCTEWE_SHIPPING_AUTOMATION_ENABLED = false;

chrome.runtime.onMessageExternal.addListener(
  (message, sender, sendResponse) => {
    console.log("OCTEWE SHIPPING BRIDGE RECEIVED:", message?.type);
    if (message?.type !== "OCTEWE_SHIPPING_TEST") {
      return false;
    }

    if (!OCTEWE_SHIPPING_AUTOMATION_ENABLED) {
      sendResponse({
        success: false,
        error: "Automated shipping comparison is paused pending compliance review."
      });
      return false;
    }


    (async () => {
      try {
        const image = message.image;

        if (
          !image ||
          typeof image.dataUrl !== "string" ||
          !/^data:image\/(jpeg|png);base64,/.test(image.dataUrl)
        ) {
          throw new Error("Invalid shipping-test image.");
        }

        const tabs = await chrome.tabs.query({
          url: 'https://supplier.meesho.com/*',
        });

        const catalogTabs = tabs.filter(
          (tab) =>
            tab.id &&
            tab.url?.includes("/cataloging/") &&
            tab.url?.includes("/add")
        );

        if (catalogTabs.length !== 1) {
          throw new Error(
            catalogTabs.length === 0
              ? "Open the Meesho Add Single Catalog form first."
              : "Keep exactly one Meesho Add Catalog tab open."
          );
        }

        const tab = catalogTabs[0];

        const response = await chrome.tabs.sendMessage(
          tab.id,
          {
            type: "OCTEWE_SHIPPING_TEST_IMAGE",
            image: {
              dataUrl: image.dataUrl,
              name: image.name || "octewe-shipping-test.jpg",
              type: image.type || "image/jpeg"
            }
          }
        );

        if (
          !response?.success ||
          typeof response.shippingCharge !== "number" ||
          !Number.isFinite(response.shippingCharge) ||
          response.shippingCharge < 0
        ) {
          throw new Error(
            response?.error ||
            "Meesho did not return a verified shipping charge."
          );
        }

        sendResponse({
          success: true,
          verification: "observed",
          shippingCharge: response.shippingCharge,
          currency: "INR"
        });
      } catch (error) {
        sendResponse({
          success: false,
          error:
            error instanceof Error
              ? error.message
              : String(error)
        });
      }
    })();

    return true;
  }
);
