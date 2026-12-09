# 🔍 SIRAY — AI Website System Architecture & Reverse-Engineering X-Ray

**SIRAY** is an open-source, AI-powered system architecture decomposition tool. Paste any public website URL to run a sequential 6-stage deep scan that decodes the target platform's infrastructure into clean ASCII topology diagrams, tech stacks, database schemas, VPS cost breakdowns, and an end-to-end build roadmap.

🔗 **Live App:** [https://github.io](https://rh-devlab.github.io/siray/)

---

## ✨ Core Capabilities

* **6-Stage Sequential X-Ray Pipeline:**
  1. **ASCII System Architecture:** End-to-end request flow diagrams (Client → Edge/CDN → Load Balancer → Microservices → Databases → Workers).
  2. **Frontend & Language X-Ray:** UI frameworks, state management, rendering mechanics, and required developer skill sets.
  3. **Backend & Business Logic:** API gateways, authentication flows, service decomposition, and event-driven queues.
  4. **Database & Storage Engine:** Polyglot persistence models (SQL/NoSQL), caching layers (L1–L3), and media delivery pipelines.
  5. **Hardware, VPS & Free-Tier Hacks:** Actionable infrastructure sizing and monthly cost comparisons between **Level 1 (Low-Cost VPS / Free-Tier)** and **Level 2 (Enterprise Bare-Metal / Kubernetes)**.
  6. **Master Build Roadmap:** A step-by-step, sprint-based engineering timeline for solo developers to build a legally compliant, scalable SaaS replica.
* **Free Starter Grant (5,000 Tokens):** Every new Sovereign Identity starts with **5,000 free tokens**—enough to complete the first **2 stages** (ASCII Architecture & Frontend X-Ray) immediately before topping up.
* **Smart Pause & Resume:** Automatically pauses at the exact step if tokens run out (e.g., *Paused at 03 / 06*), allowing seamless resumption after topping up without losing progress.
* **Public Free Architecture Vault:** Zero-login open archive of community-scanned blueprints. Search, view, and download full reports at zero cost.
* **Sovereign Zero-Knowledge Authentication:** Client-side 16-word cryptographic seed phrase generation. Only the SHA-256 hash is transmitted to the backend; raw seeds never leave your device.
* **Export & Cache Controls:** One-click copy as Markdown (`.md`), full report download as Plain Text (`.txt`), and cache-bypass options for fresh AI scans.

---

## 🛠 Tech Stack

* **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript (Hosted on GitHub Pages)
* **Edge Backend:** Cloudflare Workers (JSON POST API for auth, balance, and 6-step analysis)
* **AI Inference Engine:** Groq Cloud API (`qwen-2.5-32b` / `llama-3.3-70b`)
* **Payments & Ecosystem:** Telegram WebApp SDK & Telegram Stars (`XTR`) via `@siray_xray_bot`

---

## 🚀 Usage

1. Open [SIRAY X-Ray](https://rh-devlab.github.io/siray/).
2. **Browse Free Vault:** Search and download pre-scanned architectures (e.g., Spotify, Airbnb, Google Notebook) from the *Public Free Architecture Vault* with zero login.
3. **Run a New Scan:**
   * Click **Identity / Lock** → **Generate New Siray Identity** to claim your **5,000 free starter tokens**.
   * Enter any target URL (`http://` or `https://`) and click **Run Deep X-Ray**.
   * Top up additional X-Ray tokens via Telegram Stars (`XTR`)—**Pulse Pass** (15k), **Builder Pack** (45k), or **Architect Vault** (100k)—and click **Resume** to complete all 6 stages.
   * Export the completed blueprint as `.md` or `.txt`.

---

## ⚙️ Self-Hosting & Worker Configuration

1. Clone the repository:
   ```bash
   git clone https://github.com/rh-devlab/siray.git
   cd siray
   ```
2. Deploy your own Cloudflare Worker handling the following `POST` actions: `balance`, `create_invoice`, `create_browser_order`, and 6-step `analyze`.
3. Open `index.html`, access **Cloudflare Worker Settings**, and set your custom Worker endpoint URL.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
