# Shipping Optimizer

Shipping Optimizer prepares listing images in the authenticated Octewe workspace. It remains included in the ₹349/month Workspace plan. The browser processes the photo and exports square 1024 × 1024 variations. Sellers can download one JPEG, export selected images or the full ZIP, and reopen saved batches. Marketplace automation is paused. Shipping charges depend on the marketplace and shipment.

## Inputs, output and accuracy

- Upload one still PNG, JPEG or WebP, up to 20 MiB. Each side must be at least 16 pixels and at most 8,192 pixels, with at most 24 megapixels in total. Format and dimensions are checked from the file before browser decode. The decoded dimensions are then checked against the header, allowing for EXIF rotation.
- **Product** can remove the background and present the product on neutral backgrounds. **Model-worn** keeps the full photo and varies the neutral framing around it. Output preserves the original aspect ratio, uses the source pixels, and applies no generative retouching or color filters. Resizing, JPEG encoding, and browser color management can introduce small visual differences.
- Inspect each cutout against the original before using it. Segmentation can miss fine, transparent, or similarly colored details. If the browser cannot run the model or a usable cutout cannot be produced, a new batch keeps the original scene and tells the seller. Unchecking background removal also keeps the original scene.

## Model and browser requirements

The existing BiRefNet Lite ONNX model is pinned to revision `10883585422a51cbdba03688af08be8425c3bdca` of `Nablo404/birefnet-lite-webgpu`. Its model card and upstream project publish the weights under the MIT license. If the artifact is redistributed, retain the license and copyright notice. The pinned browser package is approximately 115 MB. The model uses FP16 WebGPU and a 1024 × 1024 processor input. [Pinned model and license](https://huggingface.co/Nablo404/birefnet-lite-webgpu/tree/10883585422a51cbdba03688af08be8425c3bdca) · [Upstream BiRefNet](https://github.com/ZhengPeng7/BiRefNet)

The cutout worker runs on browsers that support WebGPU with the `shader-f16` feature and OffscreenCanvas. A first use may need to download public weights and runtime assets. The photo stays on the device. The worker is terminated on cancellation and has a 60-second deadline. Canvas-based framing continues without WebGPU and uses browser image decode and export support. [WebGPU support](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) · [Bitmap decoding](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap)

In-browser rendering reuses one output canvas and a smaller thumbnail canvas. Finished images are saved as blobs. Preview URLs are released when no longer needed. The ZIP adds images one at a time and stores the existing JPEGs without recompressing them.

## Local history and recovery

History uses the existing per-account IndexedDB store and opens the full image records only when a seller opens a saved batch or the app enforces retention. Old base64 results remain readable. Generation saves a checkpoint after every eight finished images and saves any remaining finished results after success, error, or an explicit cancel. A tab or browser crash can lose work since the last completed history write.

The app keeps up to 20 batches and approximately 80 MiB per account, pruning older batches on a successful save. If the browser denies storage, the current images remain downloadable. Site storage is specific to the app origin and browser profile. It may be removed by browser eviction, site-data clearing, or private browsing. History does not sync across devices. Signing out hides history, while signing back into the same account on the same browser can restore it. Use **Delete** or **Clear all** to remove saved batches. [Browser storage limits and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)

## Cost and verification

The generation pipeline uses local canvas processing and optional local inference. It makes no paid image-generation or inference API calls. First-run public model and application downloads still consume bandwidth, and processing uses device time and power. The retired Shipping Optimizer generation endpoint returns HTTP 410.

In Chromium on an Apple Silicon Mac, a 40-image batch from a synthetic 1800 × 1200 input completed in 0.83 seconds including local history writes. Sampled renderer RSS rose by about 36 MiB during that run. The 40 JPEGs totaled 2.88 MB before ZIP container overhead. A 100-image browser run made zero billed generation or inference calls. These figures cover local canvas rendering, with device and network costs outside the measurement. A separate Chromium check ran the pinned WebGPU model on the synthetic input.

Run `OCTEWE_SHIPPING_FIXTURE_DIR=/absolute/path/to/isolated-copy node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/shipping-optimizer.mjs` to exercise the browser flow with loopback-only synthetic sessions. Set `AUTH_TEST_CHROME` when Chrome is installed elsewhere. Add `--webgpu` to exercise the pinned public model when the test browser has an FP16 WebGPU adapter. The test writes screenshots and downloaded fixtures under `coverage/shipping-optimizer/`.
