# SIRAY — Live-Telemetry & AI System Architecture Analyzer

**SIRAY** is an open-source, static web application that combines **real-time public HTTP telemetry** with a 6-stage AI analysis pipeline to generate educational system architecture blueprints for any public website.

Instead of guessing blindly or claiming deep server-side access, SIRAY first inspects publicly observable signals (HTTP response headers, CDN fingerprints, and initial HTML signatures) and instructs the AI to separate **observed facts** from **inferred architectural estimates**.


<div align="center">
  <br />
  <p><strong>🔗 Live Web App: <a href="https://rh-devlab.github.io/siray/">Siray</a></strong></p>
</div>



---

## How It Works (Verified Architecture)

1. **Public Telemetry Collection:** When a public URL (`http://` or `https://`) is submitted, the edge worker performs a safe, read-only `GET` request (blocking private/local IP ranges) to capture live headers (`Server`, `Content-Type`, `Content-Security-Policy`), CDN providers (Cloudflare, AWS CloudFront, Akamai, Fastly, Vercel, Netlify), frontend signatures (Next.js, React, Vue, Angular, Svelte, WordPress, Shopify), and external script hosts.
2. **Grounded 6-Stage AI Decomposition:** The observed telemetry is passed into a sequential 6-step prompt pipeline with strict grounding rules—requiring unverified infrastructure details to be explicitly labeled as **"Inferred"** or **"Unknown"**:
   * **01. ASCII System Architecture:** High-level request flow topology and component mapping.
   * **02. Frontend & Language X-Ray:** Detected client-side frameworks, required developer concepts, and Level 1 (OSS) vs. Level 2 (Enterprise) stack estimates.
   * **03. Backend & Business Logic:** Inferred API gateways, auth flows, services, and queues.
   * **04. Database & Storage Engine:** Estimated persistence models, caching layers, and media delivery setups.
   * **05. Hardware, VPS & Free-Tier Hacks:** Actionable infrastructure sizing comparing low-cost VPS setups against dedicated/Kubernetes deployments.
   * **06. Master Build Roadmap:** A 30-day step-by-step engineering plan for solo developers building a comparable, legally compliant web platform.

---

## Key Features

* **Client-Side Zero-Knowledge Identity:** Generates a 16-word alphanumeric seed phrase directly in the browser using `window.crypto.getRandomValues`. Only the SHA-256 hash is sent to the backend; raw seed phrases never leave the user's device.
* **5,000 Free Starter Tokens:** Every newly created identity (both Web Browser and Telegram Mini App) automatically receives **5,000 free tokens**, sufficient to run initial stages before topping up.
* **Resilient Auto-Retry & Queue Handling:** Automatically retries transient network drops or high-traffic rate limits (`HTTP 429`) in the background without losing scan progress, and cleanly pauses if token balance reaches zero (`HTTP 402`).
* **Public Free Architecture Vault:** Completed 6-stage scans are cached and listed in a searchable, zero-login public archive for instant viewing and `.txt` / `.md` export.
* **Telegram Stars (`XTR`) Integration:** Supports native Telegram Mini App invoices as well as browser-to-bot deep-link checkouts (`@siray_xray_bot`).

---

## Tech Stack

* **Frontend:** Pure Semantic HTML5, Layered CSS3 (`@layer` with Dark/Light themes), and Modular Vanilla JavaScript (ES2022+, zero external frameworks or build steps) hosted on GitHub Pages.
* **Edge Backend:** Cloudflare Workers with Cloudflare KV storage for caching, rate-limiting, and token ledger state.
* **AI Inference:** OpenAI-compatible LLM Inference API with multi-key rotation and timeout failover.
* **Payments:** Telegram WebApp SDK & Telegram Bot API (`XTR` Stars).


---

## Usage

1. Visit [Siray](https://rh-devlab.github.io/siray).
2. **Explore Free Vault:** Search and download previously scanned public blueprints directly from the **Public Free Architecture Vault** without creating an account.
3. **Run a Live Scan:**
   * Open **Identity / Lock** and click **Generate New Siray Identity** (save your 16-word phrase offline) to claim your **5,000 free tokens**.
   * Enter any public `http://` or `https://` URL and click **Run Deep X-Ray**.
   * If your balance runs out mid-scan, top up via **Telegram Stars (`XTR`)** and click **Resume** to finish all 6 stages.
   * Copy the full report in Markdown (`.md`) or download it as a Plain Text (`.txt`) file.

---

## Limitations & Transparency

* **Not a Penetration Testing Tool:** SIRAY only reads publicly accessible homepage headers and initial HTML (up to 60 KB). It does not scan private ports, bypass authentication, or inspect internal server code.
* **AI Estimations:** Because internal backend architectures are hidden behind CDNs like Cloudflare, stages 3 through 6 rely on architectural inference grounded against observed telemetry rather than internal server telemetry.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.


<div align="center">
  <br />
  <p><strong>Made in India with ❤️ for makers around the world.</strong></p>
</div>
