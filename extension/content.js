(() => {
  "use strict";

  console.log("Octewe extension loaded on Meesho");

  // Prevent duplicate injection
  if (window.__OCTEWE_LOADED__) return;
  window.__OCTEWE_LOADED__ = true;

  // --------------------------------------------------
  // OCTEWE HELPERS
  // --------------------------------------------------

  function createOcteweButton() {
    if (document.getElementById("octewe-floating-button")) return;

    const button = document.createElement("button");

    button.id = "octewe-floating-button";
    button.innerText = "OCTEWE";

    Object.assign(button.style, {
      position: "fixed",
      right: "24px",
      bottom: "24px",
      zIndex: "999999",
      background: "#000000",
      color: "#ffffff",
      border: "none",
      borderRadius: "10px",
      padding: "12px 18px",
      fontSize: "14px",
      fontWeight: "600",
      fontFamily: "Arial, sans-serif",
      cursor: "pointer",
      boxShadow: "0 4px 20px rgba(0,0,0,0.25)"
    });

    button.addEventListener("mouseenter", () => {
      button.style.transform = "scale(1.04)";
    });

    button.addEventListener("mouseleave", () => {
      button.style.transform = "scale(1)";
    });

    button.addEventListener("click", () => {
      openOctewePanel();
    });

    document.body.appendChild(button);
  }

  // --------------------------------------------------
  // OCTEWE PANEL
  // --------------------------------------------------

  function openOctewePanel() {
    if (document.getElementById("octewe-panel")) return;

    const panel = document.createElement("div");

    panel.id = "octewe-panel";

    Object.assign(panel.style, {
      position: "fixed",
      right: "24px",
      bottom: "75px",
      width: "340px",
      background: "#ffffff",
      color: "#111111",
      zIndex: "999999",
      borderRadius: "14px",
      padding: "20px",
      boxShadow: "0 10px 40px rgba(0,0,0,0.25)",
      fontFamily: "Arial, sans-serif",
      border: "1px solid #e5e5e5"
    });

    panel.innerHTML = `
      <div style="
        display:flex;
        justify-content:space-between;
        align-items:center;
        margin-bottom:16px;
      ">
        <div>
          <div style="
            font-size:18px;
            font-weight:700;
            letter-spacing:-0.5px;
          ">
            OCTEWE.
          </div>

          <div style="
            font-size:12px;
            color:#777;
            margin-top:3px;
          ">
            AI Commerce Operating System
          </div>
        </div>

        <button
          id="octewe-close"
          style="
            border:none;
            background:#f3f3f3;
            width:30px;
            height:30px;
            border-radius:50%;
            cursor:pointer;
            font-size:16px;
          "
        >
          ×
        </button>
      </div>

      <div style="
        background:#f7f7f7;
        border-radius:10px;
        padding:14px;
        margin-bottom:14px;
      ">
        <div style="
          font-size:13px;
          font-weight:600;
          margin-bottom:6px;
        ">
          Meesho Catalog Automation
        </div>

        <div style="
          font-size:12px;
          color:#666;
          line-height:1.5;
        ">
          Generate and fill your product catalog directly inside the seller panel.
        </div>
      </div>

      <button
        id="octewe-read-product"
        style="
          width:100%;
          border:none;
          background:#000;
          color:#fff;
          padding:12px;
          border-radius:9px;
          font-size:13px;
          font-weight:600;
          cursor:pointer;
          margin-bottom:9px;
        "
      >
        Read Product Details
      </button>

      <button
        id="octewe-fill-demo"
        style="
          width:100%;
          border:1px solid #ddd;
          background:#fff;
          color:#111;
          padding:12px;
          border-radius:9px;
          font-size:13px;
          font-weight:600;
          cursor:pointer;
        "
      >
        Test Auto Fill
      </button>

      <div
        id="octewe-status"
        style="
          font-size:11px;
          color:#777;
          margin-top:12px;
          text-align:center;
        "
      >
        Octewe is ready.
      </div>
    `;

    document.body.appendChild(panel);

    document
      .getElementById("octewe-close")
      .addEventListener("click", () => {
        panel.remove();
      });

    document
      .getElementById("octewe-read-product")
      .addEventListener("click", readProductDetails);

    document
      .getElementById("octewe-fill-demo")
      .addEventListener("click", () => {
        fillProductFields({
          title: "Premium Kitchen Storage Container",
          description:
            "High quality kitchen storage container designed for everyday household use.",
          keywords:
            "kitchen storage, storage container, kitchen organizer"
        });
      });
  }

  // --------------------------------------------------
  // READ PRODUCT DETAILS
  // --------------------------------------------------

  function readProductDetails() {
    const status = document.getElementById("octewe-status");

    if (status) {
      status.innerText = "Scanning seller panel...";
    }

    const inputs = Array.from(
      document.querySelectorAll("input, textarea")
    );

    const productData = inputs
      .map((input) => ({
        tag: input.tagName,
        type: input.type || "",
        name: input.name || "",
        placeholder: input.placeholder || "",
        value: input.value || ""
      }))
      .filter((item) => item.value || item.placeholder || item.name);

    console.log("OCTEWE PRODUCT DATA:", productData);

    if (status) {
      status.innerText =
        `Found ${productData.length} editable fields.`;
    }

    // Send data to extension background/popup
    window.postMessage(
      {
        source: "OCTEWE",
        type: "PRODUCT_DATA",
        data: productData
      },
      "*"
    );

    chrome.runtime.sendMessage({
      type: "PRODUCT_DATA",
      data: productData
    });
  
    return productData;
}

  // --------------------------------------------------
  // FIELD FILLING ENGINE
  // --------------------------------------------------

  function findField(possibleNames) {
    const elements = Array.from(
      document.querySelectorAll("input, textarea")
    );

    return elements.find((element) => {
      const text = [
        element.name,
        element.id,
        element.placeholder,
        element.getAttribute("aria-label")
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return possibleNames.some((name) =>
        text.includes(name.toLowerCase())
      );
    });
  }

  function setFieldValue(element, value) {
    if (!element) return false;

    const prototype =
      element.tagName === "TEXTAREA"
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;

    const setter = Object.getOwnPropertyDescriptor(
      prototype,
      "value"
    )?.set;

    if (setter) {
      setter.call(element, value);
    } else {
      element.value = value;
    }

    element.dispatchEvent(
      new Event("input", {
        bubbles: true
      })
    );

    element.dispatchEvent(
      new Event("change", {
        bubbles: true
      })
    );

    element.dispatchEvent(
      new Event("blur", {
        bubbles: true
      })
    );

    return true;
  }

  // --------------------------------------------------
  // AUTO FILL
  // --------------------------------------------------

  function fillProductFields(product) {
    const status = document.getElementById("octewe-status");

    let filled = 0;

    const titleField = findField([
      "product title",
      "title",
      "catalog title",
      "name"
    ]);

    if (titleField && product.title) {
      if (setFieldValue(titleField, product.title)) {
        filled++;
      }
    }

    const descriptionField = findField([
      "description",
      "product description"
    ]);

    if (descriptionField && product.description) {
      if (setFieldValue(descriptionField, product.description)) {
        filled++;
      }
    }

    const keywordField = findField([
      "keyword",
      "keywords",
      "search keyword",
      "tags"
    ]);

    if (keywordField && product.keywords) {
      if (setFieldValue(keywordField, product.keywords)) {
        filled++;
      }
    }

    console.log("OCTEWE FILLED FIELDS:", filled);

    if (status) {
      status.innerText =
        `Octewe filled ${filled} field${filled === 1 ? "" : "s"}.`;
    }
  }

  // --------------------------------------------------
  // RECEIVE DATA FROM EXTENSION
  // --------------------------------------------------

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message) return;

    if (message.type === "READ_PRODUCT") {
        console.log("OCTEWE: READ_PRODUCT received");

        try {
            const productData = readProductDetails();

            console.log("OCTEWE: Sending product data back:", productData);

            sendResponse({
                success: true,
                data: productData
            });
        } catch (error) {
            console.error("OCTEWE: READ_PRODUCT failed:", error);

            const status = document.getElementById("octewe-status");
            if (status) {
                status.innerText = "Failed to read product.";
            }

            sendResponse({
                success: false,
                error: error.message
            });
        }

        return true;
    }

    if (message.type === "FILL_PRODUCT") {
        fillProductFields(message.data);
    }

    if (message.type === "OPEN_OCTEWE") {
        openOctewePanel();
    }
});

  // --------------------------------------------------
  // START
  // --------------------------------------------------

  function initializeOctewe() {
    if (!document.body) return;

    createOcteweButton();

    console.log("OCTEWE: Meesho automation ready.");
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeOctewe
    );
  } else {
    initializeOctewe();
  }
})();