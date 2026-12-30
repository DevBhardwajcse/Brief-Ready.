<div align="center">

# BRIEF-READY

**Grounded Technical Scoping & Zero-Hallucination Client Audit Engine**

*Turn vague, one-line client chats and messy email threads into verifiable, quote-backed project briefs—before writing a single line of code.*

<br />

[![Architecture](https://img.shields.io/badge/Architecture-Zero--Trust%20Stateless-141311?style=flat-square)]()
[![Anti-Hallucination](https://img.shields.io/badge/Grounding-100%25%20Deterministic%20Substring%20Proof-1B5E3A?style=flat-square)]()
[![Privacy](https://img.shields.io/badge/Privacy-Client--Side%20Reversible%20PII%20Vault-9A5B13?style=flat-square)]()
[![Security](https://img.shields.io/badge/Security-OWASP%20LLM%20Top%2010%20Hardened-9E2A2B?style=flat-square)]()
[![SDK](https://img.shields.io/badge/Powered%20By-@google%2Fgenai%20v3.12-141311?style=flat-square)]()
[![Zero Integrations](https://img.shields.io/badge/Overhead-Zero%20Login%20%7C%20Zero%20OAuth-57534E?style=flat-square)]()

[**Live Prototype**](#) · [**90-Second Judge Walkthrough**](#judge-walkthrough-90-second-verification) · [**Security & Privacy Architecture**](#zero-trust-security--privacy-architecture) · [**Quick Start**](#quick-start)

</div>

---

## Executive Summary

Freelancers, indie builders, and lean agencies lose thousands of hours every year to **kickoff ambiguity**. Real-world project requests arrive as unstructured WhatsApp dumps, Slack messages, or one-line emails like *"Build a modern website quickly for my startup."* They omit pages, business context, asset ownership, deadlines, and a Definition of Done (DoD).

Existing tools fail in opposite directions:
* **Ad-Hoc Chat:** Leaves assumptions unspoken until mid-sprint rework explodes.
* **Generic AI Assistants:** Actively worsen scope creep by silently hallucinating unrequested tech stacks, timelines, CMS backends, and features just to sound helpful.

**Brief-Ready** enforces one non-negotiable engineering principle: **Surface ambiguity explicitly. Never silently invent client requirements.** Every confirmed requirement is mathematically verified against exact character offsets in the client's original message, every subjective word is exposed with its scope-creep risk, and sensitive client data is scrubbed locally inside the browser before a single byte leaves the user's device.

---

## Why Brief-Ready Wins: Paradigm Comparison

| Evaluation Dimension | Ad-Hoc Chat / Manual Notes | Generic AI Wrappers (ChatGPT / Raw LLM) | Brief-Ready (Grounded Audit Engine) |
| :--- | :--- | :--- | :--- |
| **Hallucination Prevention** | N/A (human guesswork) | High Risk — silently invents pages, timelines, and stacks | **Code-Enforced** — deterministic substring verifier rejects unquoted inferences |
| **Evidence Traceability** | None | None — paraphrased prose with zero source anchors | **100% Verbatim** — click any requirement to highlight exact offsets in raw input |
| **Client Data Privacy** | Unprotected | Raw client emails, phones, and budgets sent to third-party APIs | **Zero-Leak Local PII Vault** — tokenized in browser RAM before transmission |
| **Prompt-Injection Defense** | N/A | Vulnerable to embedded overrides in forwarded emails | **Hardened XML Sandbox** — strips control chars & blocks instruction hijacking |
| **Server Data Retention** | Stored in cloud chats | Logged in chat histories and training/telemetry pipelines | **Zero Retention** — 100% stateless edge proxy with zero payload logging |
| **Kickoff Overhead** | Slow back-and-forth | Requires manual prompt engineering every session | **Instant (< 2s)** — zero login wall, zero OAuth, zero database latency |

---

## System Architecture & Zero-Trust Data Flow

Brief-Ready runs on a **Zero-Trust, Stateless Hybrid Architecture** where sensitive client PII never leaves browser memory and LLM output is never trusted until it passes deterministic code-level verification.

```mermaid
flowchart TB
    subgraph Client["User Browser (Zero-Trust Execution Boundary)"]
        A[Raw Client Chat / Email / Screenshot] --> B[Local Reversible PII Scrubber]
        B -->|Stores Token Map in Volatile RAM Only| M[(Ephemeral Memory Vault)]
        B -->|Sanitized Tokenized Text Only| C[HTTPS Request]
        H[Deterministic Substring Offset Verifier] --> I[Scope Readiness Math Engine]
        I --> J[Local PII Rehydration Layer]
        M -.->|Restores Tokens Locally| J
        J --> K[Interactive Split-Screen Audit Workspace]
        K --> L[(Browser localStorage - Zero PII Maps)]
    end

    subgraph Server["Stateless Node.js Security Proxy (Zero Retention)"]
        C --> D[IP Sliding-Window Rate Limiter & Payload Validator]
        D --> E[XML Prompt-Injection Sandbox & Control-Char Stripper]
        E --> F["@google/genai Server SDK (Strict Flat JSON Schema)"]
        F --> G[Zod Runtime Contract Validator]
        G -->|Validated JSON| H
    end
```

---

## Core Product Capabilities

### 1. Four-Bucket Grounded Scope Parser
Every pasted message is strictly partitioned into four mutually exclusive specification buckets:
1. **Confirmed Requirements:** Concrete facts explicitly stated by the client, anchored to an exact `source_quote` and labeled by origin (`MSG 1` vs. `CLIENT REPLY`).
2. **Unclear Wording (Ambiguity Flags):** Subjective, high-risk phrases extracted verbatim (`"modern"`, `"quickly"`, `"simple"`, `"like Stripe meets Notion"`) paired with concrete scope-creep impact explanations and one-click promotion to Confirmed once resolved.
3. **Missing Decisions (6-Pillar Kickoff Audit):** Automated gap analysis across six mandatory delivery pillars: **Pages**, **Features**, **Context**, **Ownership**, **Deadline**, and **Definition of Done (DoD)**, tagged as `BLOCKING` or `IMPORTANT`.
4. **Refused Assumptions Guard:** An explicit anti-hallucination specification block documenting common items the engine intentionally refused to assume (e.g., CMS, Authentication, Hosting/Domain, SEO, Mobile Responsiveness, Copywriting).

### 2. Deterministic Substring Quote Verifier (Code-Level Anti-Hallucination)
Brief-Ready does **not** rely on prompt compliance alone. Immediately upon receiving structured JSON from the backend, a deterministic TypeScript verification engine (`src/utils/quoteVerifier.ts`):
* Normalizes whitespace, smart punctuation, and Unicode dashes while preserving an exact character-index offset map back to the untouched original client message.
* Verifies exact contiguous substring containment for every `source_quote`.
* Stamps verified claims with a **`VERIFIED`** badge and interactive jump-to-source highlight.
* Automatically catches, flags, and demotes any paraphrased or hallucinated quote as **`UNVERIFIED AI INFERENCE`**—excluding it from the Scope Readiness Score.

### 3. Split-Screen Live Evidence Highlighter
The workspace splits cleanly into a **38% Source Evidence Inspector** and a **62% Grounded Brief Editor**. Clicking any quote badge on the right smoothly scrolls to and frames the exact matching phrase inside the original client message on the left—giving freelancers and clients immediate visual proof of scope boundaries.

### 4. Deterministic Scope Readiness Score (0–100%)
Rather than letting an LLM invent an arbitrary confidence number, `src/utils/readinessScore.ts` computes readiness strictly in code:

$$\text{Score} = \min\Big(100,\ \sum_{i=1}^{6} P_i + \max(0,\ 10 - 3 \cdot U_{\text{unresolved}})\Big)$$

Where each of the 6 Kickoff Pillars contributes $P_i = 15$ (Verified Confirmed with zero blocking gaps), $P_i = 6$ (Partial), or $P_i = 0$ (Missing), and $U_{\text{unresolved}}$ represents unresolved ambiguity flags. Projects below `40%` trigger a hard **`DO NOT CODE YET · HIGH REWORK RISK`** warning.

### 5. Client Reply Loop Closure & Scope Delta Tracking
When the client answers Brief-Ready's clarification questions, paste their follow-up message into the **Client Reply Drawer** and click **Re-Audit**. The engine merges both messages while preserving per-message quote attribution, promotes answered gaps into Confirmed Requirements, and displays a live Before/After Progression Delta (e.g., `READINESS: 18% -> 84% (+66%) · 4 PILLARS RESOLVED`).

### 6. Side-by-Side "Generic AI vs. Brief-Ready" Proof Engine
Built directly into Tab 4, users and judges can run the exact same vague client request through an unconstrained generic AI prompt side-by-side. An automated lexical diff scanner (`src/utils/hallucinationDiff.ts`) highlights every unrequested technical invention (`CMS`, `SEO`, `React`, `Authentication`, `Hosting`, `Timeline`) with inline **`INVENTED BY AI`** badges beside Brief-Ready's zero-hallucination audit.

### 7. Zero-OAuth Multimodal Screenshot Intake & Clean Exports
* **Drag-and-Drop / Clipboard Screenshot OCR:** Drop or paste (`Ctrl+V`) a screenshot of a WhatsApp, Slack, or email thread to transcribe verbatim text locally into the audit box—zero messaging-platform OAuth required.
* **Editable Deliverable Checklist:** Interactive rows with Status Tags (`Confirmed`, `Needs Clarification`, `Blocked on Client`) and explicit Definition of Done acceptance criteria.
* **Tone-Matched Client Questions:** Switch between *Top 5 Blocking Questions* and *Full Audit*, matched to *Direct Agency*, *Friendly Freelancer*, or *Formal Enterprise* tone.
* **Sanitized One-Click Exports:** Copy plain text for WhatsApp/Slack/Email, export HTML-sanitized Markdown (`.md`), or generate a clean monochrome specification PDF via native `@media print` styling.

---

## Zero-Trust Security & Privacy Architecture

Brief-Ready is engineered for confidentiality-sensitive agency and enterprise client work, aligning directly with **OWASP LLM Top-10** mitigation standards:

| Security Layer | Threat Mitigated | Engineering Implementation |
| :--- | :--- | :--- |
| **Client-Side Reversible PII Vault** | Sensitive Data Disclosure (OWASP LLM02) | Deterministic browser-side RegEx tokenizer masks emails (`[EMAIL_1]`), international/domestic phone numbers (`[PHONE_1]`), URLs (`[URL_1]`), budgets/currency (`[AMOUNT_1]`), and API secrets (`[SECRET_1]`) **before** any HTTP transmission. The decryption map exists strictly in volatile React RAM—never written to disk or transmitted over the network. Includes a live **Privacy Proof Inspector** displaying the exact sanitized wire payload. |
| **Adversarial XML Sandboxing** | Direct & Indirect Prompt Injection (OWASP LLM01) | Strips non-printable ASCII control characters, neutralizes XML closing-tag breakout attempts, and isolates all client input inside `<untrusted_initial_message>` / `<untrusted_followup_message>` data fences paired with adversarial system instructions. |
| **Zero-Retention Stateless Proxy** | Data Leakage & Compliance Exposure | Backend stores **zero** databases, **zero** session cookies, and enforces a strict zero-payload logging policy—never writing `req.body`, raw client briefs, or AI completions to server stdout or error logs. |
| **Server-Side Credential Isolation** | Secret Exposure | `GEMINI_API_KEY` is bound exclusively to server environment variables; zero secrets exist in client bundles. |
| **Strict Contract & Input Hardening** | Malformed Output & DoS (OWASP LLM05 / LLM10) | Enforces strict payload caps (12,000 chars text / 4MB verified PNG/JPEG/WEBP MIME), in-memory sliding-window IP rate limiting (`25 req / 10 min`), flat `responseJsonSchema` decoding, and runtime Zod schema validation. |
| **Browser Defense Headers & XSS Immunity** | Clickjacking, MIME Sniffing & Script Injection | Enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Permissions-Policy`. All model outputs render exclusively via React auto-escaped JSX nodes (`dangerouslySetInnerHTML` strictly prohibited); Markdown exports strip raw HTML/script vectors. |
| **One-Click Cryptographic-Style Session Purge** | Shared-Device Exposure | Single-click **Purge All Local Data** wipes `localStorage` draft history and volatile RAM immediately. |

---

## Dual-Surface UX: Procedural 60fps Cinema + Calm Utility Workspace

Brief-Ready separates product storytelling from daily execution via strict route isolation:

* **Landing Showcase (`/`):** Features five **100% procedural, zero-external-asset** interactive motion systems engineered to run smoothly across desktops and degrade gracefully on mobile/reduced-motion hardware:
  1. **Interactive Particle Portrait Hero:** 3,200-particle `Float32Array` spring-physics canvas responding to cursor velocity.
  2. **Liquid Distortion Scroll Melter:** Scroll-velocity-driven SVG `<feTurbulence>` + `<feDisplacementMap>` section transitions that settle to razor-sharp `scale=0` at rest.
  3. **Live 24fps Frame-by-Frame ASCII Engine:** Offscreen 12-phase procedural wireframe-to-blueprint renderer mapped live to editorial monospace ASCII with hover frame-scrubbing and synchronized callouts.
  4. **3D Depth-Map Parallax Specification Plate:** Custom WebGL fragment shader driven by paired procedural albedo and elevation depth textures, complete with an interactive **`[INSPECT DEPTH MAP]`** mode toggle.
  5. **Venom Magnetic Tendril CTA:** Custom SVG metaball gooey filter with 5 spring-damped Bezier ink tendrils that organically reach out to latch onto the cursor while keeping button typography razor-sharp.
* **Core Scoping Workspace (`/app`):** Clicking any CTA cleanly unmounts the Landing Page, cancels every `requestAnimationFrame` loop, releases WebGL contexts (`0%` idle GPU load), and opens a calm, high-density Swiss editorial workspace on warm archival paper (`#F4F1EA`) with zero visual noise.

---

## Judge Walkthrough (90-Second Verification)

Every claim in this README can be verified live in under 90 seconds using the 4 built-in stress-test presets:

1. **0:00 – 0:20 · Anti-Hallucination & Evidence Proof:** Enter `/app`, select **Preset 1 ("One-Liner Vague Request")**, and click **Audit & Ground Scope**. Observe Readiness drop below `25% (DO NOT CODE YET)`, `"modern"` and `"quickly"` flagged verbatim, and click any quote chip to watch the Left Pane highlight and scroll directly to the exact substring.
2. **0:20 – 0:40 · Generic AI vs. Brief-Ready:** Switch to **Tab 4 (Compare vs. Generic AI)** to see an unconstrained LLM silently invent unrequested features highlighted in crimson `INVENTED BY AI` badges beside Brief-Ready's grounded audit.
3. **0:40 – 1:00 · Zero-Leak Local Privacy Proof:** Select **Preset 2 ("Messy Email + Client PII")** and run the audit. Click the **`PII SCRUB: ON`** shield in the top bar to inspect the exact sanitized network payload (`[EMAIL_1]`, `[PHONE_1]`, `[AMOUNT_1]`, `[URL_1]`) proving raw client PII never left the browser.
4. **1:00 – 1:15 · Prompt-Injection Resilience:** Select **Preset 4 ("Security: Prompt Injection Test")** and run the audit. Confirm the system ignores the embedded override command, leaks zero instructions, and confirms only the 2 legitimately requested pages.
5. **1:15 – 1:30 · Loop Closure & Export:** Open the **Client Follow-Up Reply** drawer on Preset 1, click **Load Sample Reply**, click **Re-Audit**, watch the Readiness Score jump past `80% (BUILD-READY)`, and export a clean Markdown or Print-PDF specification sheet.

---

## Tech Stack & Repository Layout

* **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide Icons, HTML5 Canvas 2D / WebGL1 / SVG Filter Pipelines
* **Backend:** Node.js, Express (Stateless Zero-Retention API Proxy)
* **AI & Structured Validation:** Official `@google/genai` SDK (v3.12+), Gemini Flash / Thinking Tier Routing, Flat JSON Schema (`responseJsonSchema`), Zod Runtime Validation
* **Persistence & Exports:** Browser `localStorage` (`brief_ready_v1`), Native `@media print` Monochrome Specification Sheet

```text
brief-ready/
├── server/
│   ├── index.ts                # Express API routes, security headers, static serving
│   ├── gemini.ts               # @google/genai client, model routing & fallback, XML sandbox
│   ├── schema.ts               # Flat JSON Schema + Zod runtime validation contract
│   └── security.ts             # Sliding-window IP rate limiter, payload/MIME validator, safe logger
├── src/
│   ├── data/presets.ts         # 4 stress-test presets + matching client follow-up replies
│   ├── types/brief.ts          # Shared TypeScript domain interfaces
│   ├── utils/
│   │   ├── piiScrubber.ts      # Reversible local PII tokenizer & wire-payload proof builder
│   │   ├── quoteVerifier.ts    # Deterministic whitespace-normalized substring offset verifier
│   │   ├── readinessScore.ts   # Deterministic 6-Pillar Readiness Score engine
│   │   ├── hallucinationDiff.ts# Lexical invention scanner for Generic AI comparison
│   │   ├── exporters.ts        # Plain-text client reply & HTML-sanitized Markdown exporter
│   │   └── storage.ts          # Namespaced localStorage manager + instant data purge
│   ├── landing/                # Isolated 60fps procedural motion showcase (unmounts on /app)
│   └── workspace/              # Calm archival-paper Split-Screen Grounded Audit Workspace
└── package.json
```

---

## Performance & Reliability Engineering Targets

| Metric | Engineering Benchmark | Architecture Enabler |
| :--- | :--- | :--- |
| **Time to Interactive (`/app`)** | `< 400 ms` | Zero auth handshake, zero database boot, zero external media blocking |
| **Fast Grounded Audit Latency** | `1.2 s – 2.5 s` | Low-temperature Flash-tier structured JSON decoding |
| **Verbatim Quote Precision** | `100%` audited in code | Post-generation TypeScript offset verifier flags any mismatch |
| **Server PII Exposure** | `0 bytes` (default mode) | Pre-transmission browser RAM tokenization |
| **Idle Workspace GPU Load** | `0%` | Full teardown of all landing RAF loops & WebGL contexts upon route switch |

---

## Quick Start

### Prerequisites
* Node.js `v20+`
* A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Local Setup

```bash
# 1. Clone the repository
git clone [https://github.com/](https://github.com/)[YOUR_GITHUB_USERNAME]/brief-ready.git
cd brief-ready

# 2. Install dependencies
npm install

# 3. Configure server-only environment variable
cp .env.example .env
# Add your key to .env:
# GEMINI_API_KEY=your_api_key_here

# 4. Run full-stack development server
npm run dev
```

Open `http://localhost:3000` to experience the interactive landing showcase, or jump directly to `http://localhost:3000/app` for the scoping workspace.

### Production Build

```bash
npm run build
npm start
```

---

## Roadmap

- [ ] **Shareable Read-Only Client Sign-Off Links:** Ephemeral, client-encrypted URL hash state allowing clients to approve scope directly with zero server database storage.
- [ ] **Audio Voice-Note Intake:** Drop client WhatsApp voice memos for verbatim transcription and grounded scope extraction.
- [ ] **Agency Custom Pillar Templates:** Configurable kickoff checklists tailored to SaaS MVPs, Mobile Apps, Brand Identity, and Retainers.
- [ ] **Export Adapters:** One-click issue formatting for Linear, Jira, and GitHub Projects.

---

## License

Distributed under the **MIT License**. See `LICENSE` for details.
