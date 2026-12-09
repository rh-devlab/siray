# 🔍 SIRAY — AI Website System Architecture & Reverse-Engineering X-Ray

**SIRAY** is an open-source, AI-powered system architecture decomposition tool. Paste any public website URL to run a sequential 6-stage deep scan that decodes the target platform's infrastructure into clean ASCII topology diagrams, tech stacks, database schemas, VPS cost breakdowns, and an end-to-end build roadmap.

🔗 **Live App:** [https://rh-devlab.github.io/siray/](https://rh-devlab.github.io/siray/)

---

## ✨ Core Capabilities

* **6-Stage Sequential X-Ray Pipeline:**
  1. **ASCII System Architecture:** End-to-end request flow diagrams (Client → Edge/CDN → Load Balancer → Microservices → Databases → Workers).
  2. **Frontend & Language X-Ray:** UI frameworks, state management, rendering mechanics, and required developer skill sets.
  3. **Backend & Business Logic:** API gateways, authentication flows, service decomposition, and event-driven queues.
  4. **Database & Storage Engine:** Polyglot persistence models (SQL/NoSQL), caching layers (L1–L3), and media delivery pipelines.
  5. **Hardware, VPS & Free-Tier Hacks:** Actionable infrastructure sizing and monthly cost comparisons between **Level 1 (Low-Cost VPS / Free-Tier)** and **Level 2 (Enterprise Bare-Metal / Kubernetes)**.
  6. **Master Build Roadmap:** A step-by-step, sprint-based engineering timeline for solo developers to build a legally compliant, scalable SaaS replica.
* **Public Free Architecture Vault:** Zero-login open archive of community-scanned blueprints. View and download full reports at zero cost.
* **Sovereign Zero-Knowledge Authentication:** Client-side 16-word cryptographic seed phrase generation. Only the SHA-256 hash is transmitted to the backend; raw seeds never leave the user's device.
* **Scan Controls & Export:** Supports pausing/resuming scans, bypassing cache for fresh AI analysis, and one-click exporting to Markdown (`.md`) or Plain Text (`.txt`).
* **Custom Backend Routing:** Configurable Cloudflare Worker endpoint URL directly from the UI.

---

## 🛠 Tech Stack

* **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript (Hosted on GitHub Pages)
* **Edge Backend:** Cloudflare Workers (JSON POST API for auth, balance, and 6-step analysis)
* **AI Inference Engine:** Groq Cloud API (`qwen-2.5-32b` / `llama-3.3-70b`)
* **Payments & Ecosystem:** Telegram WebApp SDK & Telegram Stars (`XTR`)

---

## 🚀 Usage

1. Open [SIRAY X-Ray](https://rh-devlab.github.io/siray/).
2. **Browse Free Vault:** Scroll down to the *Public Free Architecture Vault* to inspect or download existing blueprints without logging in.
3. **Run a New Scan:**
   * Click **Identity / Lock** to generate a 16-word Sovereign Seed Phrase and authenticate.
   * Top up X-Ray tokens via Telegram Stars (`XTR`) if your balance is `0`.
   * Enter any target URL (`http://` or `https://`) and click **Run Deep X-Ray**.
   * Download the completed 6-stage report as `.md` or `.txt`.

---

## ⚙️ Self-Hosting & Worker Configuration

1. Clone the repository:
   ```bash
   git clone https://github.com/rh-devlab/siray.git
   cd siray
   ```
2. Deploy your own Cloudflare Worker handling the following `POST` actions: `balance`, `create_invoice`, `create_browser_order`, and `analyze` (steps 1–6).
3. Open `index.html` in your browser, open **Cloudflare Worker Settings**, and point the endpoint URL to your deployed Worker.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
