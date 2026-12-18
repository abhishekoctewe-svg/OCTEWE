(() => {
  console.log("🚀 OCTEWE MEESHO AUTOMATION ENGINE V2 LOADED");

  const sleep = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

  const norm = (value) =>
    String(value ?? "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  const pageInfo = () => ({
    url: location.href,
    title: document.title,
    readyState: document.readyState
  });

  // ============================================================
  // DOM INSPECTION
  // ============================================================

  function getInputs() {
    return [...document.querySelectorAll("input")].map((el, i) => ({
      index: i,
      type: el.type,
      name: el.name,
      placeholder: el.placeholder,
      value: el.value
    }));
  }

  function getTextareas() {
    return [...document.querySelectorAll("textarea")].map((el, i) => ({
      index: i,
      name: el.name,
      placeholder: el.placeholder,
      value: el.value
    }));
  }

  function getButtons() {
    return [...document.querySelectorAll("button")].map((el, i) => ({
      index: i,
      text: el.innerText?.trim(),
      ariaLabel: el.getAttribute("aria-label"),
      title: el.getAttribute("title")
    }));
  }

  function inspect() {
    return {
      page: pageInfo(),
      inputs: getInputs(),
      textareas: getTextareas(),
      buttons: getButtons()
    };
  }

  // ============================================================
  // REACT FIELD HELPERS
  // ============================================================

  function setInputValue(el, value) {
    const setter =
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set;

    if (setter) {
      setter.call(el, String(value));
    } else {
      el.value = String(value);
    }

    el.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: String(value)
    }));

    el.dispatchEvent(new Event("change", {
      bubbles: true
    }));
  }

  function setTextareaValue(el, value) {
    const setter =
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value"
      )?.set;

    if (setter) {
      setter.call(el, String(value));
    } else {
      el.value = String(value);
    }

    el.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: String(value)
    }));

    el.dispatchEvent(new Event("change", {
      bubbles: true
    }));
  }

  function findInput(name) {
    const wanted = norm(name).replace(/_/g, " ");

    const aliases = {
      color: ["color", "colour"],
      fabric: ["fabric", "material"],
      neck: ["neck", "neck type"],
      pattern: ["pattern", "pattern type"],
      occasion: ["occasion"],
      sleeve_length: ["sleeve length", "sleeve"],
      fit_shape: ["fit", "fit shape"],
      generic_name: ["generic name"],
      multipack: ["multipack", "pack"],
      style: ["style"],
      character: ["character"],
      length: ["length"],
      hemline: ["hemline"],
      brand: ["brand"],
      country_of_origin: ["country of origin", "country"],
      hsn_code: ["hsn", "hsn code"],
      supplier_gst_percent: ["gst", "gst percent"],
      print_or_pattern_type: [
        "print or pattern type",
        "pattern type",
        "print"
      ],
      sleeve_styling: [
        "sleeve styling",
        "sleeve style"
      ],
      number_of_pockets: [
        "number of pockets",
        "pockets"
      ]
    };

    const wantedLabels = aliases[name] || [wanted];

    const controls = [
      ...document.querySelectorAll(
        'input, textarea, [role="combobox"], button, [role="button"], [aria-haspopup="listbox"]'
      )
    ].filter(el => {
      const r = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);

      return (
        r.width > 0 &&
        r.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        style.opacity !== "0"
      );
    });

    const matches = (text) => {
      const value = norm(text);
      if (!value) return false;

      return wantedLabels.some(alias => {
        const a = norm(alias);
        return (
          value === a ||
          value.includes(a) ||
          a.includes(value)
        );
      });
    };

    // ============================================================
    // 1. DIRECT ATTRIBUTE MATCH
    // ============================================================

    for (const control of controls) {
      const attrs = [
        control.getAttribute("name"),
        control.getAttribute("id"),
        control.getAttribute("aria-label"),
        control.getAttribute("placeholder"),
        control.getAttribute("title"),
        control.getAttribute("data-field"),
        control.getAttribute("data-name"),
        control.getAttribute("data-testid")
      ]
        .filter(Boolean)
        .map(norm);

      if (attrs.some(matches)) {
        console.log(
          `🎯 OCTEWE DIRECT CONTROL MATCH: ${name}`,
          control
        );
        return control;
      }
    }

    // ============================================================
    // 2. LABEL -> ASSOCIATED CONTROL
    // ============================================================

    const labels = [
      ...document.querySelectorAll("label")
    ].filter(label => {
      const r = label.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    for (const label of labels) {
      const labelText = norm(
        label.innerText ||
        label.textContent ||
        ""
      );

      if (!matches(labelText)) {
        continue;
      }

      console.log(
        `🏷️ OCTEWE LABEL MATCH: ${name} -> ${labelText}`
      );

      const htmlFor = label.getAttribute("for");

      if (htmlFor) {
        const target = document.getElementById(htmlFor);

        if (target) {
          console.log(
            `🎯 OCTEWE LABEL TARGET: ${name}`,
            target
          );
          return target;
        }
      }

      const localControl =
        label.parentElement?.querySelector(
          'input, textarea, [role="combobox"], button, [role="button"], [aria-haspopup="listbox"]'
        );

      if (localControl) {
        console.log(
          `🎯 OCTEWE LABEL PARENT CONTROL: ${name}`,
          localControl
        );
        return localControl;
      }

      const container =
        label.closest(
          '[class*="field"], [class*="Field"], [class*="form"], [class*="Form"], [class*="select"], [class*="Select"], [class*="input"], [class*="Input"]'
        );

      if (container) {
        const containerControl =
          container.querySelector(
            'input, textarea, [role="combobox"], button, [role="button"], [aria-haspopup="listbox"]'
          );

        if (containerControl) {
          console.log(
            `🎯 OCTEWE LABEL CONTAINER CONTROL: ${name}`,
            containerControl
          );
          return containerControl;
        }
      }
    }

    // ============================================================
    // 3. NEARBY TEXT / FIELD CONTAINER MATCH
    // ============================================================

    for (const control of controls) {
      let parent = control.parentElement;

      for (let depth = 0; depth < 5 && parent; depth++) {
        const text = norm(
          parent.innerText ||
          parent.textContent ||
          ""
        );

        if (text.length > 0 && text.length < 500 && matches(text)) {
          console.log(
            `🔎 OCTEWE NEARBY CONTROL MATCH: ${name}`,
            control
          );
          return control;
        }

        parent = parent.parentElement;
      }
    }

    // ============================================================
    // 4. TEXT NODE / CLICKABLE ELEMENT FALLBACK
    // ============================================================

    const clickable = [
      ...document.querySelectorAll(
        'div, span, p, button, [role="button"], [role="combobox"]'
      )
    ].filter(el => {
      const r = el.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        norm(el.innerText || el.textContent || "").length > 0 &&
        norm(el.innerText || el.textContent || "").length < 150
      );
    });

    for (const el of clickable) {
      const text = norm(
        el.innerText ||
        el.textContent ||
        ""
      );

      if (!matches(text)) {
        continue;
      }

      const nearbyControl =
        el.querySelector(
          'input, textarea, [role="combobox"], button, [role="button"], [aria-haspopup="listbox"]'
        );

      if (nearbyControl) {
        console.log(
          `🎯 OCTEWE TEXT CONTAINER CONTROL: ${name}`,
          nearbyControl
        );
        return nearbyControl;
      }

      if (
        el.matches(
          'button, [role="button"], [role="combobox"], [aria-haspopup="listbox"]'
        )
      ) {
        console.log(
          `🎯 OCTEWE CLICKABLE FIELD MATCH: ${name}`,
          el
        );
        return el;
      }
    }

    console.warn(
      "⚠️ OCTEWE FIELD CONTROL NOT FOUND:",
      name
    );

    return null;
  }

  async function fillInput(name, value) {
    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ""
    ) {
      return false;
    }

    const el = findInput(name);

    if (!el) {
      console.warn("⚠️ OCTEWE FIELD NOT FOUND:", name);
      return false;
    }

    el.scrollIntoView({
      behavior: "instant",
      block: "center"
    });

    el.focus();

    setInputValue(el, value);

    el.blur();

    console.log(`✅ ${name}:`, value);

    return true;
  }

  async function fillTextarea(name, value) {
    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ""
    ) {
      return false;
    }

    const el = document.querySelector(
      `textarea[name="${CSS.escape(name)}"]`
    );

    if (!el) {
      console.warn("⚠️ OCTEWE TEXTAREA NOT FOUND:", name);
      return false;
    }

    el.scrollIntoView({
      behavior: "instant",
      block: "center"
    });

    el.focus();

    setTextareaValue(el, value);

    el.blur();

    console.log(`✅ ${name}: description filled`);

    return true;
  }

  // ============================================================
  // DROPDOWN ENGINE
  // ============================================================

  function visibleElements(selector) {
    return [...document.querySelectorAll(selector)].filter(el => {
      if (!(el instanceof HTMLElement)) return false;

      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);

      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        style.opacity !== "0"
      );
    });
  }

  function getVisibleMeeshoOptions() {
    const selectors = [
      '[role="option"]',
      '[role="listbox"] [role="option"]',
      '[role="listbox"] li',
      '[data-radix-popper-content-wrapper] [role="option"]',
      'li'
    ];

    const found = [];

    for (const selector of selectors) {
      for (const el of visibleElements(selector)) {
        const text = norm(
          el.innerText ||
          el.textContent ||
          ""
        );

        if (!text) continue;

        if (!found.some(x => x.el === el)) {
          found.push({
            el,
            text
          });
        }
      }
    }

    return found;
  }

  function getDropdownContainer(input) {
    let parent = input?.parentElement;

    for (let depth = 0; depth < 8 && parent; depth++) {
      const role = parent.getAttribute("role");

      if (
        role === "combobox" ||
        role === "listbox" ||
        parent.querySelector('[role="listbox"]')
      ) {
        return parent;
      }

      parent = parent.parentElement;
    }

    return input?.parentElement || null;
  }

  async function selectDropdown(name, desiredValue) {
    if (
      desiredValue === undefined ||
      desiredValue === null ||
      String(desiredValue).trim() === ""
    ) {
      return false;
    }

    const input = findInput(name);

    if (!input) {
      console.warn(
        "⚠️ OCTEWE DROPDOWN CONTROL NOT FOUND:",
        name
      );
      return false;
    }

    const wanted = norm(desiredValue);

    console.log(
      `🔽 OCTEWE DROPDOWN: ${name} -> "${desiredValue}"`
    );

    input.scrollIntoView({
      behavior: "instant",
      block: "center"
    });

    await sleep(100);

    input.focus();

    /*
     * Meesho uses React controlled dropdown inputs.
     * Click first so the option portal/listbox is mounted.
     */
    input.click();

    await sleep(300);

    let options = getVisibleMeeshoOptions();

    console.log(
      `🔎 ${name}: found ${options.length} visible options`
    );

    /*
     * Exact match first.
     */
    let match = options.find(
      option => norm(option.text) === wanted
    );

    /*
     * Then starts-with.
     */
    if (!match) {
      match = options.find(
        option => norm(option.text).startsWith(wanted)
      );
    }

    /*
     * Then contains.
     */
    if (!match) {
      match = options.find(
        option => norm(option.text).includes(wanted)
      );
    }

    /*
     * If Meesho opened a searchable dropdown,
     * type into the actual input and wait for React.
     */
    if (!match) {
      console.log(
        `⌨️ ${name}: typing "${desiredValue}" into dropdown`
      );

      setInputValue(input, desiredValue);

      await sleep(500);

      options = getVisibleMeeshoOptions();

      console.log(
        `🔎 ${name}: ${options.length} options after search`
      );

      match = options.find(
        option => norm(option.text) === wanted
      );

      if (!match) {
        match = options.find(
          option => norm(option.text).startsWith(wanted)
        );
      }

      if (!match) {
        match = options.find(
          option => norm(option.text).includes(wanted)
        );
      }
    }

    if (match) {
      console.log(
        `🎯 ${name}: selecting "${match.text}"`
      );

      match.el.scrollIntoView({
        behavior: "instant",
        block: "nearest"
      });

      await sleep(100);

      /*
       * Native click is the most reliable first attempt.
       */
      match.el.click();

      await sleep(300);

      /*
       * Verify the input actually received the value.
       */
      const currentValue = norm(input.value);
      if (currentValue && currentValue === wanted) {
        console.log(
          `✅ ${name}: selected "${input.value}"`
        );
        return true;
      }

      /*
       * Some Meesho dropdowns update after a mouse sequence.
       */
      match.el.dispatchEvent(
        new MouseEvent("mousedown", {
          bubbles: true,
          cancelable: true,
          view: window
        })
      );

      match.el.dispatchEvent(
        new MouseEvent("mouseup", {
          bubbles: true,
          cancelable: true,
          view: window
        })
      );

      match.el.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          view: window
        })
      );

      await sleep(500);
      const fallbackValue = norm(input.value);

      if (fallbackValue && fallbackValue === wanted) {
        console.log(
          `✅ ${name}: selection verified after fallback "${input.value}"`
        );
        return true;
      }

      console.warn(
        `❌ ${name}: selection could not be verified`,
        {
          expected: wanted,
          actual: fallbackValue
        }
      );
      return false;
    }

    console.warn(
      `❌ OCTEWE OPTION NOT FOUND: ${name} -> ${desiredValue}`
    );

    console.table(
      options.map(option => ({
        wanted,
        option: option.text
      }))
    );

    input.blur();

    return false;
  }

  // ============================================================
  // FIELD MAP
  // ============================================================

  const dropdownFields = [
    "supplier_gst_percent",
    "hsn_code",
    "color",
    "fabric",
    "fit_shape",
    "generic_name",
    "multipack",
    "neck",
    "occasion",
    "pattern",
    "print_or_pattern_type",
    "sleeve_length",
    "country_of_origin",
    "brand",
    "character",
    "hemline",
    "length",
    "number_of_pockets",
    "sleeve_styling",
    "style"
  ];

  const textFields = [
    "product_weight_in_gms",
    "supplier_product_id",
    "product_name",
    "manufacturer_name",
    "manufacturer_address",
    "manufacturer_pincode",
    "packer_name",
    "packer_address",
    "packer_pincode",
    "importer_name",
    "importer_address",
    "importer_pincode"
  ];

  // ============================================================
  // PRODUCT FIELD AUTOMATION
  // ============================================================

  function normalizeProductForMeesho(source = {}) {
    const product = { ...source };

    const fieldMap = {
      productName: "product_name",
      netWeight: "product_weight_in_gms",
      styleCode: "supplier_product_id",
      manufacturerName: "manufacturer_name",
      manufacturerAddress: "manufacturer_address",
      manufacturerPincode: "manufacturer_pincode",
      packerName: "packer_name",
      packerAddress: "packer_address",
      packerPincode: "packer_pincode",
      importerName: "importer_name",
      importerAddress: "importer_address",
      importerPincode: "importer_pincode",
      genericName: "generic_name",
      fitShape: "fit_shape",
      sleeveLength: "sleeve_length",
      numberOfPockets: "number_of_pockets",
      countryOfOrigin: "country_of_origin"
    };

    for (const [sourceKey, targetKey] of Object.entries(fieldMap)) {
      const value = product[sourceKey];

      if (
        (product[targetKey] === undefined ||
          product[targetKey] === null ||
          product[targetKey] === "") &&
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        product[targetKey] = value;
      }
    }

    return product;
  }

  async function fillProduct(product) {
    if (!product) {
      throw new Error("No product data received");
    }

    console.log("======================================");
    console.log("🧠 OCTEWE PRODUCT AUTOMATION");
    console.log(product);
    console.log("======================================");

    // -----------------------------
    // Text / number fields
    // -----------------------------

    for (const field of textFields) {
      if (
        product[field] !== undefined &&
        product[field] !== null &&
        product[field] !== ""
      ) {
        await fillInput(
          field,
          product[field]
        );
      }
    }

    // -----------------------------
    // Dropdown fields
    // -----------------------------

    for (const field of dropdownFields) {
      if (
        product[field] !== undefined &&
        product[field] !== null &&
        product[field] !== ""
      ) {
        const filled = await selectDropdown(
          field,
          product[field]
        );

        if (!filled) {
          console.warn(
            `⚠️ OCTEWE OPTIONAL FIELD SKIPPED: ${field}`
          );
        }
      }
    }

    // -----------------------------
    // Description
    // -----------------------------

    if (product.description) {
      await fillTextarea(
        "comment",
        product.description
      );
    }

    console.log("✅ PRODUCT FIELDS AUTOMATION COMPLETE");

    // Size/price/inventory/SKU matrix must be created
    // after the main product fields are loaded.
    await fillVariants(product);
  }


  // ============================================================
  // MEESHO SIZE / VARIANT ENGINE
  // ============================================================

  function getProductSizes(product) {
    return String(product?.sizes || "")
      .split(",")
      .map(v => v.trim())
      .filter(Boolean);
  }

  function getSizeFieldValue(product, key, size) {
    const directKey = `${key}_${size}`;

    if (
      product?.[directKey] !== undefined &&
      product?.[directKey] !== null
    ) {
      return product[directKey];
    }

    return "";
  }

  function getVisibleControls() {
    return [
      ...document.querySelectorAll(
        "input, textarea, button, [role='combobox'], [role='button']"
      )
    ].filter(el => {
      if (!(el instanceof HTMLElement)) return false;

      const r = el.getBoundingClientRect();
      const st = window.getComputedStyle(el);

      return (
        r.width > 0 &&
        r.height > 0 &&
        st.display !== "none" &&
        st.visibility !== "hidden" &&
        st.opacity !== "0"
      );
    });
  }

  function findSizeSelector() {
    // 1. Try an input whose parent/container contains "Size".
    const controls = getVisibleControls();

    for (const control of controls) {
      if (!(control instanceof HTMLElement)) continue;

      let parent = control.parentElement;

      for (let depth = 0; depth < 6 && parent; depth++) {
        const text = norm(
          parent.innerText ||
          parent.textContent ||
          ""
        );

        if (
          text === "size" ||
          text.startsWith("size ") ||
          text.includes(" size ")
        ) {
          if (
            control instanceof HTMLInputElement ||
            control.getAttribute("role") === "combobox"
          ) {
            return control;
          }
        }

        parent = parent.parentElement;
      }
    }

    // 2. Fallback: first unnamed "Select" input after product name.
    const selects = [
      ...document.querySelectorAll(
        'input[placeholder="Select"]'
      )
    ].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    if (selects.length) {
      return selects[0];
    }

    return null;
  }

  async function selectMeeshoSizes(product) {
    const sizes = getProductSizes(product);

    if (!sizes.length) {
      console.log("ℹ️ OCTEWE: No sizes supplied");
      return true;
    }

    const selector = findSizeSelector();

    if (!selector) {
      console.warn(
        "⚠️ OCTEWE: Meesho Size selector not found"
      );
      return false;
    }

    console.log(
      "📏 OCTEWE: Selecting sizes:",
      sizes
    );

    selector.scrollIntoView({
      behavior: "instant",
      block: "center"
    });

    selector.click();

    await sleep(200);

    const wantedSizes = sizes.map(norm);

    const candidates = [
      ...document.querySelectorAll(
        '[role="option"], label, li, [role="checkbox"]'
      )
    ].filter(el => {
      const r = el.getBoundingClientRect();

      return (
        r.width > 0 &&
        r.height > 0 &&
        norm(el.innerText || el.textContent || "")
      );
    });

    for (const wanted of wantedSizes) {
      let match = candidates.find(
        el => norm(el.innerText || el.textContent || "") === wanted
      );

      if (!match) {
        match = candidates.find(
          el => norm(el.innerText || el.textContent || "").includes(wanted)
        );
      }

      if (match) {
        const checkbox =
          match.querySelector('input[type="checkbox"]') ||
          (match instanceof HTMLInputElement
            ? match
            : null);

        if (checkbox) {
          if (!checkbox.checked) {
            checkbox.click();
          }
        } else {
          match.click();
        }

        await sleep(40);

        console.log(
          `✅ OCTEWE SIZE SELECTED: ${wanted}`
        );
      } else {
        console.warn(
          `⚠️ OCTEWE SIZE OPTION NOT FOUND: ${wanted}`
        );
      }
    }

    // Close dropdown if still open.
    selector.blur();

    // Give React enough time to create variant rows.
    await waitForVariantRows(sizes.length);

    return true;
  }

  function getVariantRows() {
    const deleteButtons = [
      ...document.querySelectorAll("button")
    ].filter(btn => {
      const text = norm(
        btn.innerText ||
        btn.textContent ||
        ""
      );

      return text === "delete";
    });

    return deleteButtons.map(deleteButton => {
      let container = deleteButton.parentElement;

      for (let depth = 0; depth < 8 && container; depth++) {
        const inputs = [
          ...container.querySelectorAll("input")
        ].filter(input => {
          const r = input.getBoundingClientRect();

          return (
            r.width > 0 &&
            r.height > 0
          );
        });

        if (inputs.length >= 3) {
          return container;
        }

        container = container.parentElement;
      }

      return deleteButton.parentElement;
    });
  }

  async function waitForVariantRows(expectedCount) {
    for (let i = 0; i < 50; i++) {
      const rows = getVariantRows();

      if (rows.length >= expectedCount) {
        console.log(
          `✅ OCTEWE: ${rows.length} variant rows detected`
        );

        return rows;
      }

      await sleep(100);
    }

    console.warn(
      `⚠️ OCTEWE: Expected ${expectedCount} variant rows`
    );

    return getVariantRows();
  }

  function getRowInputs(row) {
    return [
      ...row.querySelectorAll("input")
    ].filter(input => {
      const r = input.getBoundingClientRect();

      return (
        r.width > 0 &&
        r.height > 0 &&
        input.type !== "checkbox" &&
        input.type !== "file"
      );
    });
  }

  function getRowText(row) {
    return norm(
      row.innerText ||
      row.textContent ||
      ""
    );
  }

  function findVariantInputByPlaceholder(row, names) {
    const wanted = names.map(norm);

    const inputs = getRowInputs(row);

    return inputs.find(input => {
      const placeholder = norm(
        input.getAttribute("placeholder") || ""
      );

      return wanted.some(
        value =>
          placeholder === value ||
          placeholder.includes(value)
      );
    }) || null;
  }

  function fillVariantInput(input, value) {
    if (
      !input ||
      value === undefined ||
      value === null ||
      String(value).trim() === ""
    ) {
      return false;
    }

    setInputValue(input, value);

    input.blur();

    return true;
  }

  async function fillVariantRow(row, size, product) {
    const inputs = getRowInputs(row);

    console.log(
      `📦 OCTEWE VARIANT ROW ${size}:`,
      inputs.map((input, index) => ({
        index,
        type: input.type,
        placeholder: input.placeholder,
        value: input.value
      }))
    );

    const values = {
      price: getSizeFieldValue(product, "price", size),
      returnPrice: getSizeFieldValue(product, "returnPrice", size),
      mrp: getSizeFieldValue(product, "mrp", size),
      inventory: getSizeFieldValue(product, "inventory", size),
      sku: getSizeFieldValue(product, "sku", size),
      chest: getSizeFieldValue(product, "chest", size),
      length: getSizeFieldValue(product, "length", size),
      shoulder: getSizeFieldValue(product, "shoulder", size)
    };

    // First try placeholders.
    const placeholderMap = {
      price: ["price", "meesho price"],
      returnPrice: ["return"],
      mrp: ["mrp"],
      inventory: ["inventory", "stock"],
      sku: ["sku", "sku id"],
      chest: ["chest"],
      length: ["length"],
      shoulder: ["shoulder"]
    };

    const used = new Set();

    for (const [key, value] of Object.entries(values)) {
      if (
        value === undefined ||
        value === null ||
        String(value).trim() === ""
      ) {
        continue;
      }

      const match = findVariantInputByPlaceholder(
        row,
        placeholderMap[key]
      );

      if (match) {
        fillVariantInput(match, value);
        used.add(match);

        console.log(
          `✅ ${size} ${key}: ${value}`
        );
      }
    }

    // Fallback for Meesho's currently anonymous variant inputs.
    //
    // We use the DOM's stable visual grouping and fill remaining
    // numeric/text controls in the same order as Octewe's table:
    //
    // price, return, mrp, inventory, sku,
    // chest, length, shoulder

    const fallbackValues = [
      values.price,
      values.returnPrice,
      values.mrp,
      values.inventory,
      values.sku,
      values.chest,
      values.length,
      values.shoulder
    ];

    let fallbackIndex = 0;

    for (const input of inputs) {
      if (used.has(input)) continue;

      if (
        fallbackIndex >= fallbackValues.length
      ) {
        break;
      }

      const value = fallbackValues[fallbackIndex];

      if (
        value !== undefined &&
        value !== null &&
        String(value).trim() !== ""
      ) {
        fillVariantInput(input, value);

        console.log(
          `🧩 ${size} fallback field ${fallbackIndex}: ${value}`
        );
      }

      fallbackIndex++;
    }

    await sleep(50);
  }

  async function fillVariants(product) {
    const sizes = getProductSizes(product);

    if (!sizes.length) {
      return true;
    }

    console.log(
      "======================================"
    );
    console.log(
      "📐 OCTEWE VARIANT ENGINE"
    );
    console.log(
      "SIZES:",
      sizes
    );
    console.log(
      "======================================"
    );

    const selected = await selectMeeshoSizes(product);

    if (!selected) {
      return false;
    }

    const rows =
      await waitForVariantRows(
        sizes.length
      );

    if (
      !rows ||
      rows.length < sizes.length
    ) {
      console.warn(
        "⚠️ OCTEWE: Variant row count mismatch",
        {
          expected: sizes.length,
          found: rows.length
        }
      );

      return false;
    }

    const orderedRows = rows.slice(
      0,
      sizes.length
    );

    for (
      let i = 0;
      i < sizes.length;
      i++
    ) {
      await fillVariantRow(
        orderedRows[i],
        sizes[i],
        product
      );
    }

    console.log(
      "✅ OCTEWE VARIANT ENGINE COMPLETE"
    );

    return true;
  }

  // ============================================================
  // SAVE CATALOG AS DRAFT
  // ============================================================

  async function saveCatalogDraft() {
    console.log("======================================");
    console.log("💾 OCTEWE: SAVING CATALOG AS DRAFT");
    console.log("======================================");

    octeweStatus(
      "Saving Catalog as draft...",
      "running"
    );

    const buttons = [
      ...document.querySelectorAll("button")
    ].filter(btn => {
      const r = btn.getBoundingClientRect();
      const st = window.getComputedStyle(btn);

      return (
        r.width > 0 &&
        r.height > 0 &&
        st.display !== "none" &&
        st.visibility !== "hidden" &&
        st.opacity !== "0"
      );
    });

    const saveButton = buttons.find(btn => {
      const text = norm(
        btn.innerText ||
        btn.textContent ||
        ""
      );

      return (
        text === "save and go back" ||
        text.includes("save and go back")
      );
    });

    if (!saveButton) {
      throw new Error(
        "Meesho 'Save and Go Back' button was not found"
      );
    }

    console.log(
      "✅ OCTEWE: Save and Go Back button found"
    );

    await chrome.storage.local.set({
      octeweJobStatus: "saving",
      octeweNavigationPending: true
    });

    saveButton.scrollIntoView({
      behavior: "instant",
      block: "center"
    });

    await sleep(300);

    saveButton.click();

    console.log(
      "💾 OCTEWE: Save and Go Back clicked"
    );

    /*
     * Never click Submit Catalog.
     *
     * We only wait for Meesho to leave the
     * /single/add page after saving.
     */
    for (let i = 0; i < 100; i++) {
      await sleep(200);

      const currentPath =
        window.location.pathname;

      if (!currentPath.includes("/single/add")) {
        console.log(
          "✅ OCTEWE: Catalog saved and left Add page",
          currentPath
        );

        await chrome.storage.local.set({
          octeweJobStatus: "draft_saved",
          octeweNavigationPending: false
        });

        octeweStatus(
          "Catalog saved as draft",
          "success"
        );

        return true;
      }
    }

    console.warn(
      "⚠️ OCTEWE: Save clicked but page did not navigate",
      window.location.href
    );

    return false;
  }


// ============================================================
  // JOB HANDLER
  // ============================================================

  

async function saveDomDiagnostic() {
  const controls = [
    ...document.querySelectorAll(
      'input, textarea, [role="combobox"], button, [aria-haspopup="listbox"]'
    )
  ];

  const diagnostic = {
    url: location.href,
    title: document.title,
    timestamp: new Date().toISOString(),
    bodyText: document.body?.innerText?.slice(0, 30000) || "",
    controls: controls.map((el, index) => ({
      index,
      tag: el.tagName,
      type: el.getAttribute("type"),
      role: el.getAttribute("role"),
      name: el.getAttribute("name"),
      id: el.id,
      ariaLabel: el.getAttribute("aria-label"),
      placeholder: el.getAttribute("placeholder"),
      title: el.getAttribute("title"),
      dataField: el.getAttribute("data-field"),
      dataName: el.getAttribute("data-name"),
      value: el.value ?? "",
      text: (el.innerText || el.textContent || "").trim().slice(0, 500),
      outerHTML: el.outerHTML.slice(0, 2000)
    }))
  };

  console.log("🔎 OCTEWE DOM DIAGNOSTIC:", {
    url: diagnostic.url,
    controls: diagnostic.controls.length
  });

  try {
    const response = await chrome.runtime.sendMessage({
      type: "OCTEWE_DOWNLOAD_DIAGNOSTIC",
      payload: diagnostic
    });

    if (response?.ok) {
      console.log("✅ OCTEWE DOM DIAGNOSTIC DOWNLOADED");
    } else {
      console.error(
        "❌ OCTEWE DIAGNOSTIC DOWNLOAD ERROR:",
        response?.error || "Unknown error"
      );
    }
  } catch (error) {
    console.error("❌ OCTEWE DIAGNOSTIC SEND ERROR:", error);
  }
}


  // ============================================================
  // MEESHO CATALOG PAGE NAVIGATION
  // ============================================================

  
/* OCTEWE_CATEGORY_AUTOPILOT_V1 */

/* OCTEWE_CATEGORY_RESULT_FIX_V2 */

async function octeweCategoryClick(labels, labelForLog = "") {

  const targets = (Array.isArray(labels) ? labels : [labels])
    .map(x => norm(String(x)))
    .filter(Boolean);

  console.log(
    "🔍 OCTEWE: Looking for category targets:",
    targets
  );

  for (let attempt = 0; attempt < 30; attempt++) {

    const all = Array.from(
      document.querySelectorAll(
        'button,[role="button"],a,li,div,span'
      )
    );

    const candidates = all
      .filter(el => {

        if (!el || !el.isConnected) return false;

        const r = el.getBoundingClientRect();

        if (!r.width || !r.height) return false;

        const style = getComputedStyle(el);

        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          style.opacity === "0"
        ) {
          return false;
        }

        const text = norm(
          el.innerText || el.textContent || ""
        );

        if (!text) return false;

        /*
         * EXACT + PARTIAL MATCHING
         *
         * Example:
         * Target: "tshirts"
         * Result: "tshirts in men fashion"
         */

        return targets.some(target =>
          text === target ||
          text.includes(target) ||
          target.includes(text)
        );

      })
      .sort((a, b) => {

        const aText = norm(
          a.innerText || a.textContent || ""
        );

        const bText = norm(
          b.innerText || b.textContent || ""
        );

        const aExact = targets.some(
          target => aText === target
        );

        const bExact = targets.some(
          target => bText === target
        );

        // Exact match gets highest priority
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;

        // Then prefer smaller elements
        const ar = a.getBoundingClientRect();
        const br = b.getBoundingClientRect();

        return (
          ar.width * ar.height
        ) - (
          br.width * br.height
        );

      });

    if (candidates.length) {

      const el = candidates[0];

      const matchedText = (
        el.innerText ||
        el.textContent ||
        ""
      ).trim();

      console.log(
        "🎯 OCTEWE: Clicking category:",
        labelForLog || matchedText
      );

      console.log(
        "🎯 OCTEWE: Matched visible text:",
        matchedText
      );

      el.scrollIntoView({
        behavior: "instant",
        block: "center"
      });

      await sleep(300);

      el.dispatchEvent(
        new MouseEvent("mousedown", {
          bubbles: true,
          cancelable: true,
          view: window
        })
      );

      el.dispatchEvent(
        new MouseEvent("mouseup", {
          bubbles: true,
          cancelable: true,
          view: window
        })
      );

      el.click();

      await sleep(1200);

      return true;

    }

    await sleep(400);

  }

  console.warn(
    "⚠️ OCTEWE: Category not found:",
    targets
  );

  return false;

}


async function octeweCategorySearch(text) {
  const wanted = String(text || "").trim();

  if (!wanted) return false;

  console.log(
    "🔎 OCTEWE: Waiting for Meesho category search input..."
  );

  let input = null;

  // Wait up to 15 seconds because Meesho loads dynamically.
  for (let attempt = 0; attempt < 50; attempt++) {

    const inputs = Array.from(
      document.querySelectorAll("input")
    );

    input = inputs.find(el => {
      if (!el || !el.isConnected) return false;

      const rect = el.getBoundingClientRect();

      if (
        rect.width < 100 ||
        rect.height < 20
      ) {
        return false;
      }

      const style = window.getComputedStyle(el);

      if (
        style.display === "none" ||
        style.visibility === "hidden"
      ) {
        return false;
      }

      const placeholder = String(
        el.placeholder ||
        el.getAttribute("placeholder") ||
        ""
      ).toLowerCase();

      return (
        placeholder.includes("sarees") ||
        placeholder.includes("search category") ||
        placeholder.includes("search")
      );
    });

    if (input) break;

    await sleep(300);
  }

  // FINAL FALLBACK:
  // Find the largest visible text input on the category page.
  if (!input) {

    const visibleInputs = Array.from(
      document.querySelectorAll("input")
    ).filter(el => {
      if (!el || !el.isConnected) return false;

      const rect = el.getBoundingClientRect();

      return (
        rect.width > 200 &&
        rect.height > 20 &&
        !el.disabled &&
        el.type !== "hidden"
      );
    });

    if (visibleInputs.length) {
      input = visibleInputs
        .sort((a, b) => {
          const ar = a.getBoundingClientRect();
          const br = b.getBoundingClientRect();

          return (
            (br.width * br.height) -
            (ar.width * ar.height)
          );
        })[0];
    }
  }

  if (!input) {

    console.error(
      "❌ OCTEWE: CATEGORY SEARCH INPUT NOT FOUND AFTER WAITING"
    );

    console.log(
      "🔍 OCTEWE: Inputs detected:",
      Array.from(document.querySelectorAll("input"))
        .map(el => ({
          placeholder: el.placeholder,
          type: el.type,
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height
        }))
    );

    return false;
  }

  console.log(
    "✅ OCTEWE: Category search input found:",
    input.placeholder || "(no placeholder)"
  );

  input.scrollIntoView({
    behavior: "instant",
    block: "center"
  });

  input.focus();

  await sleep(300);

  const setter =
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )?.set;

  // Clear existing value.
  if (setter) {
    setter.call(input, "");
  } else {
    input.value = "";
  }

  input.dispatchEvent(
    new Event("input", {
      bubbles: true
    })
  );

  await sleep(300);

  // Enter category.
  if (setter) {
    setter.call(input, wanted);
  } else {
    input.value = wanted;
  }

  input.dispatchEvent(
    new Event("input", {
      bubbles: true
    })
  );

  input.dispatchEvent(
    new Event("change", {
      bubbles: true
    })
  );

  console.log(
    "✅ OCTEWE: Category search entered:",
    wanted
  );

  await sleep(2500);

  return true;
}

async function octeweClickCategoryResult(job) {
  const leaf = String(
    job?.leafCategory ||
    job?.meeshoCategory ||
    job?.meesshoCategory ||
    ""
  ).trim();

  const productCategory = String(
    job?.productCategory || ""
  ).trim();

  const aliases = [
    leaf,
    productCategory,
    "Tshirts",
    "T-Shirts",
    "T Shirts",
    "T-Shirt",
    "T Shirt"
  ].filter(Boolean);

  const unique = [...new Set(aliases)];

  for (const label of unique) {
    const clicked = await octeweCategoryClick(
      [label],
      label
    );

    if (clicked) return true;
  }

  return false;
}

/* OCTEWE_CATEGORY_FLOW_FIX_V3 */

async function octeweRunCategoryAutopilot(job) {

  console.log("🤖 OCTEWE: CATEGORY AUTOPILOT STARTED");

  const category = String(
    job?.category || job?.mainCategory || ""
  ).trim();

  const subCategory = String(
    job?.subCategory || ""
  ).trim();

  const productCategory = String(
    job?.productCategory || ""
  ).trim();

  const leaf = String(
    job?.leafCategory ||
    job?.meeshoCategory ||
    job?.meesshoCategory ||
    ""
  ).trim();

  console.log("🎯 OCTEWE: Category path:", {
    category,
    subCategory,
    productCategory,
    leaf
  });

  let categorySelected = false;

  /*
   * ==========================================
   * STEP 1 — DIRECT CATEGORY SEARCH
   * ==========================================
   */

  const directTargets = [
    leaf,
    productCategory,
    "Tshirts",
    "T-Shirts",
    "T Shirts",
    "T-Shirt",
    "T Shirt"
  ].filter(Boolean);

  for (const target of [...new Set(directTargets)]) {

    console.log(
      "🔎 OCTEWE: Trying direct category search:",
      target
    );

    const searched =
      await octeweCategorySearch(target);

    if (!searched) {
      console.warn(
        "⚠️ OCTEWE: Category search input not found"
      );
      continue;
    }

    const clicked =
      await octeweClickCategoryResult({
        leafCategory: target
      });

    if (clicked) {

      categorySelected = true;

      console.log(
        "✅ OCTEWE: Category selected successfully:",
        target
      );

      await sleep(1200);

      break;
    }
  }

  /*
   * ==========================================
   * STEP 2 — FALLBACK HIERARCHY
   *
   * ONLY RUN IF DIRECT SEARCH FAILED
   * ==========================================
   */

  if (!categorySelected) {

    console.log(
      "🧭 OCTEWE: Direct search failed; walking hierarchy"
    );

    const steps = [
      category,
      subCategory,
      productCategory,
      leaf
    ].filter(Boolean);

    for (const step of [...new Set(steps)]) {

      const clicked =
        await octeweCategoryClick(
          [
            step,
            step.replace(/^Mens\s+/i, "Men's "),
            step.replace(/^Men\s+/i, "Men's ")
          ],
          step
        );

      if (!clicked) {

        console.warn(
          "⚠️ OCTEWE: Could not click hierarchy step:",
          step
        );

        break;
      }

      categorySelected = true;

      await sleep(1000);
    }

    /*
     * Try final category once more.
     */

    if (!categorySelected) {

      const finalClicked =
        await octeweClickCategoryResult(job);

      if (finalClicked) {

        categorySelected = true;

        console.log(
          "✅ OCTEWE: Final category selected"
        );

        await sleep(1000);
      }
    }
  }

  /*
   * ==========================================
   * STOP IF CATEGORY WAS NOT SELECTED
   * ==========================================
   */

  if (!categorySelected) {

    console.warn(
      "❌ OCTEWE: No category could be selected"
    );

    octeweStatus(
      "Could not safely resolve the Meesho category",
      "warning"
    );

    return false;
  }

  /*
   * STEP 3 — UPLOAD IMAGE ON CATEGORY PAGE
   */
  console.log("🖼️ OCTEWE: Uploading image from category page");

  if (!job?.productImage?.dataUrl) {
    console.error("❌ OCTEWE: Product image missing from job");
    octeweStatus("Product image missing", "error");
    return false;
  }

  const imageUploaded =
    await uploadOcteweProductImage(job.productImage);

  if (!imageUploaded) {
    console.error("❌ OCTEWE: Category-page image upload failed");
    await chrome.storage.local.set({
      octeweJobStatus: "error",
      octeweNavigationPending: false,
      octeweImageUploadedForJob: false
    });
    octeweStatus("Image upload failed — automation stopped", "error");
    return false;
  }

  await chrome.storage.local.set({
    octeweImageUploadedForJob: true,
    octeweJobStatus: "image_uploaded"
  });

  console.log("✅ OCTEWE: Image attached; waiting for Meesho Product Details");


  /* OCTEWE_MEESHO_CONFIRMATION_MODAL_FIX_V1 */

  console.log("🔎 OCTEWE: Checking Meesho Products in a catalog modal");

  let confirmationDialog = null;

  for (let attempt = 0; attempt < 40; attempt++) {
    const dialogs = Array.from(
      document.querySelectorAll('[role="dialog"], [aria-modal="true"]')
    );

    confirmationDialog = dialogs.find(dialog => {
      const rect = dialog.getBoundingClientRect();
      const visible = rect.width > 0 && rect.height > 0;
      const text = String(dialog.innerText || "").toLowerCase();

      return visible && text.includes("products in a catalog");
    });

    if (confirmationDialog) break;
    await sleep(200);
  }

  if (confirmationDialog) {
    const continueButton = Array.from(
      confirmationDialog.querySelectorAll('button, [role="button"]')
    ).find(button => {
      const text = norm(button.innerText || button.textContent || "");
      return text === "continue" && !button.disabled;
    });

    if (!continueButton) {
      console.error("❌ OCTEWE: Continue button not found inside confirmation modal");
      octeweStatus("Meesho confirmation button not found", "error");
      return false;
    }

    console.log("➡️ OCTEWE: Clicking confirmation modal Continue");
    continueButton.click();

    let modalClosed = false;

    for (let attempt = 0; attempt < 40; attempt++) {
      await sleep(200);

      const stillVisible = confirmationDialog.isConnected &&
        confirmationDialog.getBoundingClientRect().width > 0 &&
        String(confirmationDialog.innerText || "")
          .toLowerCase()
          .includes("products in a catalog");

      if (!stillVisible) {
        modalClosed = true;
        break;
      }
    }

    if (!modalClosed) {
      console.error("❌ OCTEWE: Confirmation modal did not close");
      octeweStatus("Meesho confirmation modal did not close", "error");
      return false;
    }

    console.log("✅ OCTEWE: Confirmation modal closed");
    await sleep(800);
  } else {
    console.log("ℹ️ OCTEWE: No confirmation modal detected; continuing");
  }

  /* OCTEWE_PRODUCT_DETAILS_UI_FIX_V2 */

  /*
   * ==========================================
   * STEP 4 — WAIT FOR PRODUCT DETAILS
   *
   * IMPORTANT:
   * Meesho may switch the UI from
   * Select Category -> Add Product Details
   * WITHOUT changing the URL.
   *
   * So detect BOTH URL and visible UI.
   * ==========================================
   */

  console.log(
    "🔎 OCTEWE: Waiting for Add Product Details UI"
  );

  for (let i = 0; i < 40; i++) {

    const path = window.location.pathname;

    const pageText = norm(
      document.body?.innerText || ""
    );

    /*
     * Detect the actual Product Details form,
     * not merely the Step 2 heading.
     */
    const productDetailsVisible = [
      "product, size and inventory",
      "gst",
      "hsn code",
      "net weight",
      "product name",
      "size"
    ].every(label => pageText.includes(label));

    /*
     * Original URL-based detection.
     */
    const routeReached =
      path.includes("/cataloging/") &&
      (
        path.includes("/single/add") ||
        path.includes("/add-product")
      );

    console.log(
      `⏳ OCTEWE: Checking Product Details ${i + 1}/40`,
      {
        path,
        routeReached,
        productDetailsVisible
      }
    );

    if (
      routeReached ||
      productDetailsVisible
    ) {

      console.log(
        "🎉 OCTEWE: Add Product Details reached!"
      );

      console.log(
        "📍 OCTEWE: Detection:",
        {
          routeReached,
          productDetailsVisible
        }
      );

      await chrome.storage.local.set({
        octeweJobStatus: "ready",
        octeweNavigationPending: false
      });

      octeweStatus(
        "Meesho Add Product Details reached",
        "success"
      );

      return true;
    }

    await sleep(500);
  }

  console.warn(
    "⚠️ OCTEWE: Category selected but Product Details UI was not detected"
  );

  return false;

}

async function openMeeshoAddCatalogPage(job) {

  /* OCTEWE_CATEGORY_AUTOPILOT_GUARD_V1 */

  if (
    window.location.pathname.includes("/cataloging/") &&
    window.location.pathname.includes("/single/select-category")
  ) {
    console.log(
      "🟣 OCTEWE: CATEGORY AUTOPILOT GUARD ACTIVE"
    );

    await chrome.storage.local.set({
      octeweCatalogJob: job,
      octeweJobStatus: "category_selection",
      octeweImageUploadedForJob: false,
      octeweJobCreatedAt: Date.now(),
      octeweNavigationPending: true
    });

    octeweStatus(
      "Automatically selecting Meesho category...",
      "running"
    );

    const result =
      await octeweRunCategoryAutopilot(job);

    if (result) {
      return true;
    }

    return false;
  }


  // ============================================================
  // OCTEWE: Meesho Growth Home -> Cataloging route
  // Meesho may open the automation from /growth/<store>/home.
  // Do not search for "Add Single Catalog" on Growth Home.
  // Navigate directly to the known Cataloging page first.
  // ============================================================
  const currentPath = window.location.pathname;

  if (
    currentPath.includes("/growth/") &&
    currentPath.includes("/home")
  ) {
    const growthMatch = currentPath.match(/\/growth\/([^/]+)\/home/);

    if (growthMatch && growthMatch[1]) {
      const storeId = growthMatch[1];

      const catalogListUrl =
        `${window.location.origin}/panel/v3/new/cataloging/${storeId}/catalogs/single`;

      console.log(
        "🧭 OCTEWE: Growth Home detected"
      );

      console.log(
        "➡️ OCTEWE: Navigating directly to Cataloging:",
        catalogListUrl
      );

      await chrome.storage.local.set({
        octeweCatalogJob: job,
        octeweJobStatus: "navigating",
        octeweJobCreatedAt: Date.now(),
        octeweNavigationPending: true
      });

      octeweStatus(
        "Opening Meesho Cataloging...",
        "running"
      );

      window.location.href = catalogListUrl;

      for (let i = 0; i < 120; i++) {
        await sleep(500);

        const nextPath = window.location.pathname;

        if (
          nextPath.includes("/cataloging/") &&
          (
            nextPath.includes("/catalogs/single") ||
            nextPath.includes("/single/select-category") ||
            nextPath.includes("/single/add")
          )
        ) {
          console.log(
            "✅ OCTEWE: Meesho Cataloging page reached:",
            nextPath
          );

          await chrome.storage.local.set({
            octeweJobStatus: "ready",
            octeweNavigationPending: false
          });

          return true;
        }
      }

      console.warn(
        "🟡 OCTEWE: Cataloging navigation is still pending"
      );

      return false;
    }
  }


    const path = window.location.pathname;

    // ------------------------------------------------------------
    // Already on the final Add Single Catalog form
    // ------------------------------------------------------------
    if (
      path.includes("/cataloging/") &&
      path.includes("/single/add")
    ) {
      console.log(
        "✅ OCTEWE: Already on Add Single Catalog page"
      );

      octeweStatus(
        "Add Single Catalog opened",
        "success"
      );

      return true;
    }

    // ------------------------------------------------------------
    // Meesho may start us on the Supplier Home page.
    //
    // Example:
    // /panel/v3/growth/<id>/home
    //
    // From there we need to open "Upload Catalog" before looking
    // for "Add Single Catalog".
    // ------------------------------------------------------------

    if (
      path.includes("/panel/v3/growth/") &&
      path.includes("/home")
    ) {
      console.log(
        "🏠 OCTEWE: Meesho Supplier Home detected"
      );

      octeweStatus(
        "Opening Meesho Catalogs...",
        "running"
      );

      await chrome.storage.local.set({
        octeweCatalogJob: job,
        octeweJobStatus: "navigating",
        octeweJobCreatedAt: Date.now(),
        octeweNavigationPending: true
      });

      let uploadButton = null;

      // Wait for Meesho's SPA UI to render.
      for (let i = 0; i < 60 && !uploadButton; i++) {
        const candidates = [
          ...document.querySelectorAll(
            "button, a, [role='button'], [role='link']"
          )
        ].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });

        uploadButton = candidates.find(el => {
          const text = norm(
            el.innerText ||
            el.textContent ||
            ""
          );

          return (
            text === "upload catalog" ||
            text.includes("upload catalog")
          );
        });

        if (!uploadButton) {
          await sleep(250);
        }
      }

      if (!uploadButton) {
        console.warn(
          "⚠️ OCTEWE: Upload Catalog button/link not found on Supplier Home"
        );

        octeweStatus(
          "Could not find Meesho Upload Catalog",
          "error"
        );

        return false;
      }

      console.log(
        "✅ OCTEWE: Upload Catalog control found"
      );

      uploadButton.scrollIntoView({
        behavior: "instant",
        block: "center"
      });

      await sleep(300);

      console.log(
        "🧭 OCTEWE: Opening Meesho Upload Catalog"
      );

      uploadButton.click();

      // Wait for Meesho's cataloging route.
      for (let i = 1; i <= 120; i++) {
        await sleep(250);

        const currentPath =
          window.location.pathname;

        if (
          currentPath.includes("/cataloging/")
        ) {
          console.log(
            "✅ OCTEWE: Meesho Catalog page reached:",
            currentPath
          );

          await chrome.storage.local.set({
            octeweJobStatus: "ready",
            octeweNavigationPending: false
          });

          // Re-enter the same navigation engine now that
          // Meesho has moved into the cataloging flow.
          return await openMeeshoAddCatalogPage(job);
        }

        if (i % 10 === 0) {
          console.log(
            `🧭 OCTEWE: Waiting for Catalog page ${i}/120`
          );
        }
      }

      console.warn(
        "⚠️ OCTEWE: Upload Catalog click did not reach cataloging route:",
        window.location.href
      );

      return false;
    }

    // ------------------------------------------------------------
    // Meesho uses an intermediate category-selection route.
    //
    // IMPORTANT:
    // We do not blindly guess or click a category.
    // The seller selects the correct Meesho category.
    // Once Meesho reaches /single/add, Octewe continues automatically.
    // ------------------------------------------------------------

    if (
    path.includes("/cataloging/") &&
    path.includes("/single/select-category")
  ) {
    console.log("🟡 OCTEWE: Meesho category-selection page detected");

    await chrome.storage.local.set({
      octeweCatalogJob: job,
      octeweJobStatus: "category_selection",
      octeweJobCreatedAt: Date.now(),
      octeweNavigationPending: true
    });

    octeweStatus(
      "Selecting the exact Meesho category...",
      "running"
    );

    const selected = await autoSelectMeeshoCategory(job);

    if (selected) {
      console.log(
        "✅ OCTEWE: Category selected, waiting for Add Product Details"
      );

      for (let i = 0; i < 120; i++) {
        if (
          window.location.pathname.includes("/cataloging/") &&
          window.location.pathname.includes("/single/add")
        ) {
          console.log(
            "🎉 OCTEWE: Add Product Details page reached"
          );

          await chrome.storage.local.set({
            octeweJobStatus: "ready",
            octeweNavigationPending: false
          });

          octeweStatus(
            "Meesho Add Product Details ready",
            "success"
          );

          return true;
        }

        await sleep(500);
      }

      console.warn(
        "🟡 OCTEWE: Category was selected but Add Product Details page did not load yet"
      );

      return false;
    }

    console.warn(
      "🟡 OCTEWE: Automatic category selection could not safely determine the category"
    );

    await chrome.storage.local.set({
      octeweJobStatus: "category_selection",
      octeweNavigationPending: false
    });

    octeweStatus(
      "Could not safely select the Meesho category. Please select it manually.",
      "warning"
    );

    return false;
  }

    // ------------------------------------------------------------
    // We are on the catalog list page.
    // Click Meesho's real Add Single Catalog button.
    // ------------------------------------------------------------
    console.log(
      "🧭 OCTEWE: Meesho catalog list page detected"
    );

    octeweStatus(
      "Opening Add Single Catalog...",
      "running"
    );

    await chrome.storage.local.set({
      octeweCatalogJob: job,
      octeweJobStatus: "ready",
      octeweJobCreatedAt: Date.now(),
      octeweNavigationPending: true
    });

    // ------------------------------------------------------------
    // Robust Add Single Catalog detection.
    // Meesho may render this control as a button, link, or
    // role="button" depending on the current SPA build.
    // ------------------------------------------------------------

    let addButton = null;

    for (let attempt = 1; attempt <= 80 && !addButton; attempt++) {
      const candidates = [
        ...document.querySelectorAll(
          "button, a, [role='button'], [role='link'], [tabindex]"
        )
      ].filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });

      addButton = candidates.find(el => {
        const text = norm(
          el.innerText ||
          el.textContent ||
          el.getAttribute("aria-label") ||
          el.getAttribute("title") ||
          ""
        );

        return (
          text === "add single catalog" ||
          text.includes("add single catalog")
        );
      });

      if (!addButton) {
        // Some Meesho SPA builds render the text after the
        // initial route transition.
        if (attempt % 10 === 0) {
          console.log(
            `🧭 OCTEWE: Waiting for Add Single Catalog ${attempt}/80`
          );
        }

        await sleep(250);
      }
    }

    if (!addButton) {
      console.warn(
        "⚠️ OCTEWE: Add Single Catalog control not found after waiting"
      );

      octeweStatus(
        "Meesho Catalog page opened, but Add Single Catalog was not found.",
        "error"
      );

      await chrome.storage.local.set({
        octeweJobStatus: "catalog_list",
        octeweNavigationPending: false
      });

      return false;
    }

    console.log(
      "✅ OCTEWE: Add Single Catalog control found:",
      addButton.tagName,
      addButton.innerText || addButton.textContent || ""
    );

    addButton.scrollIntoView({
      behavior: "instant",
      block: "center"
    });

    await sleep(300);

    console.log(
      "✅ OCTEWE: Clicking Add Single Catalog"
    );

    addButton.click();

    // ------------------------------------------------------------
    // IMPORTANT:
    // First expect /select-category.
    // Then expect /add.
    // ------------------------------------------------------------
    for (let i = 0; i < 150; i++) {
      await sleep(200);

      const currentPath =
        window.location.pathname;

      console.log(
        `🧭 OCTEWE: Navigation check ${i + 1}/150:`,
        currentPath
      );

      if (
        currentPath.includes("/cataloging/") &&
        currentPath.includes("/single/add")
      ) {
        console.log(
          "✅ OCTEWE: Reached Add Single Catalog form"
        );

        octeweStatus(
          "Add Single Catalog opened",
          "success"
        );

        return true;
      }

      if (
        currentPath.includes("/cataloging/") &&
        currentPath.includes("/single/select-category")
      ) {
        
/* OCTEWE_CATEGORY_NAVIGATION_FIX_V2 */

console.log(
  "🟡 OCTEWE: Reached Meesho category-selection route"
);

console.log(
  "🤖 OCTEWE: Launching category autopilot immediately"
);

await chrome.storage.local.set({
  octeweCatalogJob: job,
  octeweJobStatus: "category_selection",
  octeweJobCreatedAt: Date.now(),
  octeweNavigationPending: true
});

octeweStatus(
  "Automatically selecting Meesho category...",
  "running"
);

const categoryResult =
  await octeweRunCategoryAutopilot(job);

console.log(
  "🤖 OCTEWE: Category autopilot result:",
  categoryResult
);

/*
 * IMPORTANT:
 * Stop the old 150-check navigation loop.
 * The category autopilot now owns the workflow.
 */
return categoryResult;


        octeweStatus(
          "Meesho category selection opened",
          "running"
        );

        await chrome.storage.local.set({
          octeweJobStatus: "category_selection",
          octeweNavigationPending: true
        });

        // Continue waiting for the final /single/add route.
        continue;
      }
    }

    console.warn(
      "⚠️ OCTEWE: Navigation timeout:",
      window.location.href
    );

    return false;
  }

  async function waitForMeeshoForm() {
    console.log("⏳ OCTEWE: Waiting for actual Product Details fields...");

    for (let i = 0; i < 100; i++) {
      const productName = document.querySelector(
        'input[name="product_name"]'
      );
      const productWeight = document.querySelector(
        'input[name="product_weight_in_gms"]'
      );

      if (productName || productWeight) {
        console.log("✅ OCTEWE: Product Details fields detected");
        return true;
      }

      await sleep(200);
    }

    console.warn("⚠️ OCTEWE: Product Details fields not detected");
    return false;
  }


  // ============================================================
  // OCTEWE PRODUCT IMAGE UPLOAD ENGINE
  // ============================================================

  function dataUrlToFile(image) {
    if (!image?.dataUrl) {
      throw new Error("No product image data received");
    }

    const parts = image.dataUrl.split(",");
    const meta = parts[0] || "";
    const base64 = parts[1] || "";

    const mimeMatch = meta.match(/data:(.*?);base64/);

    const mime =
      image.type ||
      (mimeMatch ? mimeMatch[1] : "image/jpeg");

    const binary = atob(base64);

    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    return new File(
      [bytes],
      image.name || "octewe-product-image.jpg",
      { type: mime }
    );
  }

  async function uploadOcteweProductImage(image) {

    if (!image?.dataUrl) {

      console.warn(
        "⚠️ OCTEWE: No product image attached to this job"
      );

      return false;
    }

    console.log(
      "🖼️ OCTEWE: Starting DIRECT Meesho image upload"
    );

    octeweStatus(
      "Uploading product image...",
      "running"
    );

    let file;

    try {

      file = dataUrlToFile(image);

    } catch (error) {

      console.error(
        "❌ OCTEWE: Could not create image File:",
        error
      );

      return false;
    }

    console.log(
      "🖼️ OCTEWE IMAGE FILE CREATED:",
      {
        name: file.name,
        type: file.type,
        size: file.size
      }
    );

    /*
     * Wait specifically for the REAL
     * Meesho image input.
     *
     * We already discovered:
     *
     * id="addImages"
     */

    let input = null;

    for (let attempt = 0; attempt < 100; attempt++) {

      input = document.querySelector(
        '#addImages'
      );

      if (
        input &&
        input.isConnected &&
        !input.disabled
      ) {

        console.log(
          "🎯 OCTEWE: Real Meesho image input found",
          {
            id: input.id,
            accept: input.accept,
            multiple: input.multiple
          }
        );

        break;
      }

      await sleep(100);
    }

    if (!input) {

      console.error(
        "❌ OCTEWE: #addImages input was not found"
      );

      octeweStatus(
        "Could not find Meesho image uploader",
        "error"
      );

      return false;
    }

    try {

      const dataTransfer = new DataTransfer();

      dataTransfer.items.add(file);

      /*
       * Use the browser's native setter.
       *
       * This is better than replacing the
       * files property with a custom getter.
       */

      const filesSetter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "files"
      )?.set;

      if (!filesSetter) {

        throw new Error(
          "Native HTMLInputElement.files setter not available"
        );
      }

      filesSetter.call(
        input,
        dataTransfer.files
      );

      console.log(
        "✅ OCTEWE: File assigned to #addImages"
      );

      /*
       * Trigger events Meesho / React may listen to.
       */

      input.dispatchEvent(
        new Event("input", {
          bubbles: true,
          composed: true
        })
      );

      input.dispatchEvent(
        new Event("change", {
          bubbles: true,
          composed: true
        })
      );

      console.log(
        "📢 OCTEWE: Image input/change events dispatched"
      );

      /*
       * Give Meesho time to process the image.
       */

      for (let attempt = 0; attempt < 50; attempt++) {

        const fileCount =
          input.files?.length || 0;

        console.log(
          `🔍 OCTEWE IMAGE VERIFY ${attempt + 1}:`,
          fileCount,
          "file(s) attached"
        );

        if (fileCount > 0) {

          console.log(
            "✅ OCTEWE: Image successfully attached to Meesho input"
          );

          await sleep(1500);

          octeweStatus(
            "Product image uploaded",
            "success"
          );

          return true;
        }

        await sleep(100);
      }

      console.error(
        "❌ OCTEWE: Image file disappeared after assignment"
      );

      return false;

    } catch (error) {

      console.error(
        "❌ OCTEWE: Direct image upload failed:",
        error
      );

      octeweStatus(
        "Product image upload failed",
        "error"
      );

      return false;
    }
  }

  async function handleJob(job) {

    /*
     * The background worker can deliver the job while
     * Meesho is still on /catalogs/single.
     *
     * Open the actual Add Single Catalog form first.
     */
    if (
      !(
        location.pathname.includes("/cataloging/") &&
        location.pathname.includes("/single/add")
      )
    ) {
      const opened = await openMeeshoAddCatalogPage(job);
      if (!opened) {
        console.warn("⚠️ OCTEWE: Could not reach Product Details");
        return;
      }
      console.log(
        "✅ OCTEWE: Category flow completed; continuing handleJob"
      );
    }

    const formReady =
      await waitForMeeshoForm();

    if (!formReady) {
      throw new Error(
        "Meesho catalog form did not become ready"
      );
    }

    octeweStatus(
      `Job received — ${job?.catalogs?.length || 0} catalogs`,
      "running"
    );

    console.log("======================================");
    console.log("🚀 OCTEWE CATALOG JOB RECEIVED");
    console.log("CATALOG COUNT:", job?.catalogs?.length || 0);
    console.log("======================================");

    await chrome.storage.local.set({
      octeweJobStatus: "running",
      octeweCurrentPage: location.href,
      octeweCurrentCatalog: 0,
      octeweNavigationPending: false
    });

    await saveDomDiagnostic();

    if (!job?.catalogs?.length) {
      console.warn("❌ OCTEWE: NO CATALOGS");
      return;
    }

    const firstCatalog =
      job.catalogs[0];

    const product =
      firstCatalog?.product ||
      firstCatalog ||
      {};

    // AI-generated catalog content lives at the catalog level.
    // Merge it into the product object so Meesho receives
    // the generated title and description.
    const productContext =
      job?.productContext ||
      {};

    const catalogProduct = {
      ...productContext,
      ...product,

      // Preserve the ORIGINAL category hierarchy from Octewe.
      category:
        productContext.category ||
        product.category ||
        "",

      subCategory:
        productContext.subCategory ||
        product.subCategory ||
        "",

      leafCategory:
        productContext.leafCategory ||
        product.leafCategory ||
        "",

      selectedCategory:
        productContext.selectedCategory ||
        product.selectedCategory ||
        "",

      selectedProduct:
        productContext.selectedProduct ||
        product.selectedProduct ||
        "",

      // Aliases for the category autopilot.
      productCategory:
        productContext.productCategory ||
        product.leafCategory ||
        product.selectedCategory ||
        product.productCategory ||
        "",

      leaf:
        productContext.leaf ||
        product.leafCategory ||
        product.selectedCategory ||
        product.leaf ||
        "",

      product_name:
        firstCatalog?.title ||
        product.product_name ||
        productContext.product_name ||
        "",

      description:
        firstCatalog?.description ||
        product.description ||
        productContext.description ||
        "",

      seoKeywords:
        firstCatalog?.keywords ||
        product.seoKeywords ||
        []
    };

    Object.assign(
      catalogProduct,
      normalizeProductForMeesho(catalogProduct)
    );

    octeweStatus(
      "Filling Catalog 1...",
      "running"
    );

    console.log(
      "🗂️ OCTEWE ORIGINAL PRODUCT CONTEXT:",
      job?.productContext
    );

    console.log(
      "🗂️ OCTEWE CATEGORY DATA:",
      {
        category: catalogProduct.category,
        subCategory: catalogProduct.subCategory,
        leafCategory: catalogProduct.leafCategory,
        selectedCategory: catalogProduct.selectedCategory,
        selectedProduct: catalogProduct.selectedProduct,
        productCategory: catalogProduct.productCategory,
        leaf: catalogProduct.leaf
      }
    );

    console.log("🧠 OCTEWE CATALOG PAYLOAD:", catalogProduct);

    // Step 1 normally uploads the image. Check persisted state
    // before attempting any fallback upload on Product Details.
    const uploadState = await chrome.storage.local.get([
      "octeweImageUploadedForJob"
    ]);

    if (!uploadState.octeweImageUploadedForJob) {
      const imageUploaded =
        await uploadOcteweProductImage(job?.productImage);

      if (!imageUploaded) {
        throw new Error(
          "Product image upload failed; refusing to save incomplete draft"
        );
      }

      await chrome.storage.local.set({
        octeweImageUploadedForJob: true
      });
    } else {
      console.log("✅ OCTEWE: Step 1 image upload already completed");
    }

    await fillProduct(catalogProduct);

    await chrome.storage.local.set({
      octeweJobStatus: "fields_filled",
      octeweCurrentCatalog: 1
    });

    octeweStatus(
      "Catalog 1 fields completed",
      "success"
    );

    console.log("======================================");
    console.log("🎯 OCTEWE FIRST CATALOG FILLED");
    console.log("======================================");

    /*
     * Save Catalog 1 as a Meesho draft.
     *
     * IMPORTANT:
     * We NEVER click "Submit Catalog".
     */
    const saved = await saveCatalogDraft();

    if (!saved) {
      throw new Error(
        "Catalog 1 could not be confirmed as saved"
      );
    }

    console.log("======================================");
    console.log("💾 OCTEWE CATALOG 1 DRAFT SAVED");
    console.log("======================================");
  }

  // ============================================================
  // DIAGNOSTIC
  // ============================================================

  async function runDropdownDiagnostic() {
    console.log("======================================");
    console.log("🔬 OCTEWE DROPDOWN DIAGNOSTIC");
    console.log("======================================");

    const dropdowns = dropdownFields
      .map(name => {
        const el = findInput(name);

        if (!el) {
          return {
            name,
            found: false
          };
        }

        return {
          name,
          found: true,
          value: el.value,
          placeholder: el.placeholder,
          outerHTML: el.outerHTML.slice(0, 500)
        };
      });

    console.table(dropdowns);

    await chrome.storage.local.set({
      octeweDropdownDiagnostic: dropdowns,
      octeweJobStatus: "dropdown_diagnostic_complete"
    });

    console.log("✅ DROPDOWN DIAGNOSTIC COMPLETE");
  }


  // ============================================================
  // OCTEWE LIVE STATUS OVERLAY
  // ============================================================

  function octeweStatus(message, state = "info") {
    let box = document.getElementById("octewe-live-status");

    if (!box) {
      box = document.createElement("div");
      box.id = "octewe-live-status";

      Object.assign(box.style, {
        position: "fixed",
        top: "20px",
        right: "20px",
        zIndex: "2147483647",
        padding: "14px 18px",
        borderRadius: "10px",
        background: "#111",
        color: "#fff",
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        fontWeight: "600",
        boxShadow: "0 8px 30px rgba(0,0,0,.25)",
        maxWidth: "340px",
        pointerEvents: "none"
      });

      document.body.appendChild(box);
    }

    const prefix =
      state === "success" ? "✅" :
      state === "error" ? "❌" :
      state === "running" ? "⚙️" :
      "🟣";

    box.textContent = `${prefix} OCTEWE: ${message}`;

    if (state === "success") {
      setTimeout(() => {
        if (box) box.remove();
      }, 3000);
    }
  }

  // ============================================================
  // RECOVER STORED JOB
  // ============================================================

  async function recoverStoredJob() {
    try {
      const data = await chrome.storage.local.get([
        "octeweCatalogJob",
        "octeweJobStatus"
      ]);

      if (
        data.octeweCatalogJob &&
        (
          data.octeweJobStatus === "ready" ||
          data.octeweJobStatus === "navigating" ||
          data.octeweJobStatus === "category_selection"
        )
      ) {
        console.log(
          "🔄 OCTEWE: Recovering pending catalog job..."
        );

        octeweStatus(
          "Pending job detected — starting Catalog 1",
          "running"
        );

        await handleJob(data.octeweCatalogJob);
      }
    } catch (error) {
      console.error(
        "OCTEWE RECOVERY ERROR:",
        error
      );
    }
  }

  // ============================================================
  // MESSAGE HANDLER
  // ============================================================

  chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {

      if (
        message?.type ===
        "OCTEWE_START_DRAFT"
      ) {
        handleJob(message.job)
          .then(() => {
            sendResponse({
              success: true
            });
          })
          .catch(error => {
            console.error(
              "❌ OCTEWE AUTOMATION ERROR:",
              error
            );

            chrome.storage.local.set({
              octeweJobStatus: "error",
              octeweJobError: String(error)
            });

            sendResponse({
              success: false,
              error: String(error)
            });
          });

        return true;
      }

      if (
        message?.type ===
        "OCTEWE_INSPECT_PAGE"
      ) {
        sendResponse({
          success: true,
          ...inspect()
        });

        return true;
      }

      if (
        message?.type ===
        "OCTEWE_INSPECT_DROPDOWNS"
      ) {
        runDropdownDiagnostic()
          .then(() => {
            sendResponse({
              success: true,
              dropdowns: dropdownFields
                .map(name => ({
                  name,
                  found: !!findInput(name),
                  value: findInput(name)?.value || ""
                }))
            });
          })
          .catch(error => {
            sendResponse({
              success: false,
              error: String(error)
            });
          });

        return true;
      }
    }
  );

  // ============================================================

  // ============================================================
  // SHIPPING OPTIMIZER - INDEPENDENT TEST HANDLER
  // ============================================================

  let octeweShippingTestBusy = false;

  function readOcteweShippingCharge() {
    const row = [...document.querySelectorAll("p")].find(
      element => /^Shipping\s*\(added separately\)/i.test(
        element.textContent?.trim() || ""
      )
    );

    if (!row) return null;

    const match = row.textContent.match(/₹\s*([\d,]+(?:\.\d+)?)/);
    if (!match) return null;

    const charge = Number(match[1].replace(/,/g, ""));
    return Number.isFinite(charge) && charge >= 0
      ? charge
      : null;
  }



  function getOcteweShippingPreviewUrl() {
    const preview = document.querySelector(
      'img[alt="customer-product-img"]'
    );

    if (!(preview instanceof HTMLImageElement)) {
      return null;
    }

    if (!preview.complete || preview.naturalWidth === 0) {
      return null;
    }

    return preview.currentSrc || preview.src || null;
  }


  async function waitForOcteweShippingPreviewChange(
    previousUrl,
    timeoutMs = 30000
  ) {
    if (!previousUrl) {
      throw new Error(
        "Cannot verify image replacement without the previous preview."
      );
    }

    const startedAt = Date.now();

    while (Date.now() - startedAt < timeoutMs) {
      const currentUrl = getOcteweShippingPreviewUrl();

      if (currentUrl && currentUrl !== previousUrl) {
        return currentUrl;
      }

      await sleep(250);
    }

    throw new Error(
      "Meesho Front Image preview did not update within 30 seconds."
    );
  }

  async function replaceOcteweShippingFrontImage(file) {
    const input = document.querySelector("#changeFrontImage");

    if (
      !(input instanceof HTMLInputElement) ||
      !input.isConnected ||
      input.disabled
    ) {
      throw new Error("Meesho Front Image input is unavailable.");
    }

    const transfer = new DataTransfer();
    transfer.items.add(file);

    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "files"
    )?.set;

    if (!setter) {
      throw new Error("Native file input setter unavailable.");
    }

    setter.call(input, transfer.files);


    input.dispatchEvent(
      new Event("input", {
        bubbles: true,
        composed: true
      })
    );

    input.dispatchEvent(
      new Event("change", {
        bubbles: true,
        composed: true
      })
    );

    // This only confirms browser file assignment.
    // Meesho processing must be verified separately.
    return true;
  }



  // OCTEWE SHIPPING PRICE REFRESH V1

  // OCTEWE SHIPPING NETWORK MONITOR V1
  function monitorOctewePricingRequests() {
    const startedAt = performance.now();
    const responses = [];

    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (
          entry.name.includes("getTransferPrice") &&
          entry.startTime >= startedAt &&
          entry.responseStatus === 200
        ) {
          responses.push({
            startTime: entry.startTime,
            responseEnd: entry.responseEnd
          });

          console.log(
            "[OCTEWE SHIPPING] Fresh pricing response:",
            entry.responseStatus,
            Math.round(entry.duration) + " ms"
          );
        }
      }
    });

    observer.observe({
      type: "resource",
      buffered: false
    });

    return {
      responses,
      stop: () => observer.disconnect()
    };
  }

  async function refreshOcteweShippingPrice() {
    const fields = document.querySelectorAll("#meesho_price");

    if (fields.length !== 1) {
      throw new Error("Exactly one Meesho price field is required.");
    }

    const input = fields[0];
    const originalPrice = input.value;

    if (
      input.disabled ||
      input.readOnly ||
      !originalPrice ||
      !Number.isFinite(Number(originalPrice)) ||
      Number(originalPrice) <= 0
    ) {
      throw new Error("Valid editable Meesho price required.");
    }

    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )?.set;

    if (!setter) {
      throw new Error("Native price setter unavailable.");
    }

    const update = value => {
      setter.call(input, value);

      input.dispatchEvent(
        new Event("input", { bubbles: true })
      );

      input.dispatchEvent(
        new Event("change", { bubbles: true })
      );
    };

    input.focus();

    try {
      update("");
      await sleep(150);
    } finally {
      update(originalPrice);
      input.blur();
    }

    await sleep(1000);

    if (
      !input.isConnected ||
      input.value !== originalPrice
    ) {
      throw new Error("Original price restoration not confirmed.");
    }

    console.log("[OCTEWE SHIPPING] Original price restored:", originalPrice);
  }

  async function testOcteweShippingImage(image) {
    if (octeweShippingTestBusy) {
      throw new Error("Another shipping test is already running.");
    }

    octeweShippingTestBusy = true;

    try {
      const input = document.querySelector("#changeFrontImage");

      if (
        !(input instanceof HTMLInputElement) ||
        !input.isConnected ||
        input.disabled
      ) {
        throw new Error("Meesho Front Image input is unavailable.");
      }

      const file = dataUrlToFile(image);

      if (!["image/jpeg", "image/png"].includes(file.type)) {
        throw new Error("Only JPEG and PNG images are supported.");
      }

      const previousUrl = getOcteweShippingPreviewUrl();
      let previousCharge = readOcteweShippingCharge();

      // Wait for Meesho to render its shipping breakdown.
      const shippingReadyStartedAt = Date.now();

      while (
        previousCharge === null &&
        Date.now() - shippingReadyStartedAt < 15000
      ) {
        await sleep(250);
        previousCharge = readOcteweShippingCharge();
      }
      console.log("[OCTEWE SHIPPING PRECHECK]", {
        page: location.href,
        previousUrlAvailable: !!previousUrl,
        previousCharge,
        previewFound: !!document.querySelector('img[alt="customer-product-img"]'),
        frontImageInputFound: !!document.querySelector("#changeFrontImage"),
        timestamp: new Date().toISOString()
      });


      if (!previousUrl || previousCharge === null) {
        throw new Error(
          "Meesho image preview or shipping breakdown is unavailable."
        );
      }

      let sawRecalculation = false;
      let lastCharge = previousCharge;
      let stableSince = 0;

      const observer = new MutationObserver(() => {
        const current = readOcteweShippingCharge();

        if (current === null) {
          sawRecalculation = true;
          stableSince = 0;
        } else if (current !== lastCharge) {
          lastCharge = current;
          stableSince = Date.now();
        }
      });

      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true
      });

      try {
        await replaceOcteweShippingFrontImage(file);

        const updatedPreviewUrl =
          await waitForOcteweShippingPreviewChange(
            previousUrl,
            30000
          );

        await sleep(1000);

        if (getOcteweShippingPreviewUrl() !== updatedPreviewUrl) {
          throw new Error("Image preview changed unexpectedly.");
        }

        sawRecalculation = false;
        lastCharge = readOcteweShippingCharge();
        stableSince = 0;

        const pricingMonitor = monitorOctewePricingRequests();

        try {
          await refreshOcteweShippingPrice();

          const requestStartedAt = Date.now();

          while (
            pricingMonitor.responses.length === 0 &&
            Date.now() - requestStartedAt < 15000
          ) {
            await sleep(250);
          }

          if (pricingMonitor.responses.length === 0) {
            throw new Error("Fresh pricing response not detected.");
          }

          console.log(
            "[OCTEWE SHIPPING] Network verification passed."
          );
        } finally {
          pricingMonitor.stop();
        }

        const startedAt = Date.now();
        let observedCharge = null;
        let observedSince = 0;

        while (Date.now() - startedAt < 30000) {

          if (getOcteweShippingPreviewUrl() !== updatedPreviewUrl) {
            throw new Error("Image preview changed during verification.");
          }

          const current = readOcteweShippingCharge();

          if (current !== observedCharge) {
            console.log(
              "[OCTEWE SHIPPING] Estimate stability update:",
              {
                current,
                previous: observedCharge,
                elapsedMs: Date.now() - startedAt
              }
            );
          }

          if (current === null) {
            observedCharge = null;
            observedSince = 0;
          } else {
            if (current !== observedCharge) {
              observedCharge = current;
              observedSince = Date.now();
            }

            if (Date.now() - observedSince >= 5000) {
              console.log(
                "[OCTEWE SHIPPING] Observed shipping estimate:",
                current
              );

              return current;
            }
          }

          await sleep(250);
        }

        throw new Error("Stable shipping estimate not detected.");
      } finally {
        observer.disconnect();
      }
    } finally {
      octeweShippingTestBusy = false;
    }
  }

  chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {
      if (message?.type !== "OCTEWE_SHIPPING_TEST_IMAGE") {
        return false;
      }

      testOcteweShippingImage(message.image)
        .then(shippingCharge => {
          sendResponse({
            success: true,
            verification: "observed",
            shippingCharge
          });
        })
        .catch(error => {
          sendResponse({
            success: false,
            error: String(error?.message || error)
          });
        });

      return true;
    }
  );

  // PAGE READY STATE
  // ============================================================

  chrome.storage.local.set({
    octeweMeeshoPage: true,
    octeweMeeshoUrl: location.href
  });

  console.log(
    "🟢 OCTEWE READY:",
    location.href
  );

  // Recover a pending job after Meesho navigation/reload.
  if (
    location.pathname.includes("/cataloging/") &&
    location.pathname.includes("/add")
  ) {
    setTimeout(() => {
      recoverStoredJob();
    }, 1200);
  }

})();
