import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

const SB_URL = "https://biebuwuoecmvolhhzuob.supabase.co";
const SB_KEY = "sb_publishable_4srDtloVGGu2XDW4-PRmuw_oDLnvIv_";
const ALLOWED_EMAILS = ["azariap91@gmail.com", "eloraireneisrael@gmail.com"];

const authCache = new Map();
const photoCache = new Map();
let familyCache = { emails: [], at: 0 };

async function getDynamicFamilyEmails(token) {
  if (Date.now() - familyCache.at < 20_000) return familyCache.emails;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/app_state?key=eq.main&select=value`, {
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!r.ok) return familyCache.emails;
    const rows = await r.json().catch(() => []);
    const list = Array.isArray(rows?.[0]?.value?.familyEmails)
      ? rows[0].value.familyEmails.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean)
      : [];
    familyCache = { emails: list, at: Date.now() };
    return list;
  } catch {
    return familyCache.emails;
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of authCache.entries()) {
    if (now - v.at > 60_000) authCache.delete(k);
  }
  for (const [k, v] of photoCache.entries()) {
    if (now - v.at > 60 * 60_000) photoCache.delete(k);
  }
}, 60_000).unref();

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/sw.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Service-Worker-Allowed", "/");
  res.sendFile(path.join(__dirname, "sw.js"));
});

app.get("/manifest.json", (_req, res) => {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(path.join(__dirname, "public", "manifest.json"));
});

app.get("/vendor/supabase.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(
    path.join(__dirname, "node_modules", "@supabase", "supabase-js", "dist", "umd", "supabase.js")
  );
});

app.get("/vendor/zxing.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(
    path.join(__dirname, "node_modules", "@zxing", "library", "umd", "index.min.js")
  );
});

app.get("/vendor/react.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(path.join(__dirname, "node_modules", "react", "umd", "react.production.min.js"));
});

app.get("/vendor/react-dom.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(path.join(__dirname, "node_modules", "react-dom", "umd", "react-dom.production.min.js"));
});

app.get("/vendor/prop-types.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(path.join(__dirname, "node_modules", "prop-types", "prop-types.min.js"));
});

app.get("/vendor/recharts.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(path.join(__dirname, "node_modules", "recharts", "umd", "Recharts.js"));
});

const LEGAL_STYLE = `body{margin:0;background:#F2F2F7;color:#1C1C1E;font:400 16px/1.6 -apple-system,BlinkMacSystemFont,"SF Pro Text","DM Sans",system-ui,sans-serif;padding:24px 16px 64px}@media(prefers-color-scheme:dark){body{background:#000;color:#F5F5F7}.card{background:#1C1C1E;border-color:rgba(255,255,255,.12)}a{color:#4FD1C5}}main{max-width:720px;margin:0 auto}.card{background:#fff;border:1px solid rgba(60,60,67,.12);border-radius:18px;padding:22px 20px;box-shadow:0 2px 10px rgba(0,0,0,.04)}h1{margin:0 0 8px;font-size:28px;letter-spacing:-.02em}h2{margin:22px 0 6px;font-size:18px}p,li{margin:6px 0}ul{padding-left:20px}a{color:#0A7B74;text-decoration:none;font-weight:600}.meta{color:#6E6E73;font-size:13.5px;margin-bottom:18px}`;

app.get("/privacy", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Privacy Policy — Mealy</title><style>${LEGAL_STYLE}</style></head><body><main><div class="card"><p><a href="/">← Back to Mealy</a></p><h1>Privacy Policy</h1><p class="meta">Effective date: December 2026 · Mealy</p><p>Mealy is a private family meal planner, grocery list, and kitchen inventory app. We collect only the minimum data needed to run your household planner and use zero third-party AI or advertising trackers.</p><h2>1. Information We Collect</h2><ul><li><strong>Account information:</strong> When you sign in with Google via secure cloud authentication, we receive your name, email address, and profile identifier to verify household access and label edits.</li><li><strong>Household planning data:</strong> Menus, recipes, pantry inventory, expiry dates, grocery checklists, food logs, and optional uploaded dish photos that you enter into the app.</li><li><strong>Camera &amp; Photos (optional):</strong> Accessed only when you tap to scan a barcode locally on your device or upload your own dish photo. Barcode numbers are looked up against the open Open Food Facts database; camera frames are never sent to AI models or third-party ad networks.</li></ul><h2>2. How We Use Data</h2><ul><li>Sync meal plans, grocery lists, recipes, and pantry items across your invited household members.</li><li>Look up barcode product metadata via Open Food Facts and read public factual ingredient metadata from recipe links you choose to import.</li><li>We do <strong>not</strong> sell personal data, run third-party ad trackers, or send your data to third-party AI providers.</li></ul><h2>3. Data Retention &amp; Account Deletion</h2><p>You can export all of your data or permanently delete your account access and household data at any time directly inside the app under <strong>Settings → Privacy &amp; Account → Delete account &amp; data</strong>, or by emailing the household administrator.</p><h2>4. Disclaimers</h2><p>Calorie, macronutrient, and Philippine peso (₱) cost figures are rough informational estimates only and are not medical, nutritional, or financial advice. Always verify allergen and food-safety expiry information directly on product packaging.</p><h2>5. Contact</h2><p>For privacy or data requests, contact <a href="mailto:eloraireneisrael@gmail.com">eloraireneisrael@gmail.com</a>.</p></div></main></body></html>`);
});

app.get("/terms", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Terms of Use — Mealy</title><style>${LEGAL_STYLE}</style></head><body><main><div class="card"><p><a href="/">← Back to Mealy</a></p><h1>Terms of Use</h1><p class="meta">Effective date: December 2026 · Mealy</p><h2>1. Household &amp; Personal Use</h2><p>Mealy is provided for personal and household meal planning, recipe organization, kitchen inventory tracking, and grocery management. Access is limited to authorized household accounts.</p><h2>2. Nutritional, Allergen &amp; Food Safety Notice</h2><p>Recipes, ingredient substitutions, expiry reminders, calorie/macro estimates, and cost estimates are provided for general convenience only. You are solely responsible for checking food allergies, safe cooking temperatures, and actual product expiration dates.</p><h2>3. Recipe Links, Open Data &amp; Attribution</h2><p>You retain ownership of original recipes, notes, and photos you add. When you import a recipe link, Mealy extracts only factual ingredient and timing metadata and links directly to the original publisher for full cooking instructions. Open recipe datasets and food data used by Mealy include:</p><ul><li><strong>TheMealDB</strong> (<a href="https://www.themealdb.com" target="_blank" rel="noopener noreferrer">themealdb.com</a>) — open recipe discovery and ingredient imagery.</li><li><strong>UniTools Recipes</strong> (<a href="https://theunitools.com/recipes/" target="_blank" rel="noopener noreferrer">UniTools — theunitools.com</a>) — world recipe catalog licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</li><li><strong>JSON Cookbook</strong> (<a href="https://github.com/micahcochran/json-cookbook" target="_blank" rel="noopener noreferrer">micahcochran/json-cookbook</a>) — Schema.org recipes under per-recipe Creative Commons and Public Domain licenses.</li><li><strong>Open Food Facts</strong> (<a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer">world.openfoodfacts.org</a>) — open barcode product lookups.</li></ul><h2>4. Account Termination &amp; Data Deletion</h2><p>You may stop using Mealy and delete your account data at any time from <strong>Settings → Privacy &amp; Account</strong>.</p><h2>5. Contact</h2><p>Questions about these terms? Email <a href="mailto:eloraireneisrael@gmail.com">eloraireneisrael@gmail.com</a>.</p></div></main></body></html>`);
});

app.get("/changelog", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Changelog (v1.1.0) — Mealy</title><style>${LEGAL_STYLE}</style></head><body><main><div class="card"><p><a href="/">← Back to Mealy</a></p><h1>Mealy Changelog</h1><p class="meta">Current version: v1.1.0 · Released December 20, 2026</p><h2>Version 1.1.0 — What’s New from v1.0</h2><h3>Added</h3><ul><li><strong>Halal Built-In System Tag (No Pork):</strong> Automatically tags all pork-free recipes across the catalog (excluding pork and pork-based ingredients like bacon, ham, lard, chorizo, liempo, and lechon kawali, while keeping non-pork dishes such as tuna/bangus/tofu sisig and beef/chicken alternatives). Available as a one-tap filter pill in Recipes, plus in the Meal Generator and Tag Manager.</li><li><strong>One-Tap Dietary Filter Pills:</strong> The Recipes quick-filter rail now surfaces one-tap pills for Halal and every custom dietary tag created in the Tag Manager, combinable with cuisine, style, folder, and protein filters.</li><li><strong>Sort by Ingredient Availability:</strong> Rank recipes by how many required ingredients are already in your pantry/inventory.</li><li><strong>Automatic System Tag Matching:</strong> Recipes automatically match existing system, dietary, and custom tags while remembering per-recipe manual removals.</li><li><strong>Recipe View vs. Edit Mode for Folders &amp; Tags:</strong> Tapping a folder or tag inside a recipe navigates directly to its collection page; a dedicated edit (pencil) icon toggles editing mode.</li></ul><h3>Changed</h3><ul><li><strong>Mobile-First Search &amp; Filter UI:</strong> Cleaner search row, collapsible Filters drawer, active filter summary bar, and compact quick-filter rail for less clutter on mobile.</li><li><strong>Philippines-Available Recipe Catalog:</strong> Removed 228 catalog recipes requiring ingredients unavailable in the Philippines without local alternatives (344 locally cookable recipes retained), added a PH ingredient availability guard to live discovery, and expanded local PH ingredient substitutes.</li><li><strong>Tag Pill Motion:</strong> Smooth non-zooming scaling transition and subtle hover highlight on recipe tag pills, respecting reduced-motion preferences.</li></ul><h3>Fixed</h3><ul><li><strong>True Meal Shuffling &amp; Reshuffling:</strong> Single-day swaps, full-plan shuffles, and multi-week generation now cycle across the full unseen recipe pool instead of looping between 2–3 recipes.</li><li><strong>Search Result Spacing:</strong> Fixed spacing between recipe names and metadata in search/picker rows.</li></ul><h2>Version 1.0.0 — Initial Release</h2><ul><li>Household meal planner &amp; calendar with customizable servings, leftover prioritization, and day skipping.</li><li>Smart grocery list with Philippine peso (₱) estimates, pantry inventory &amp; expiry tracking, ingredient swaps, and Open Food Facts barcode scanning.</li><li>Recipe book with custom folders, tags, favorites, notes, Cook Mode, and dish photos.</li><li>Supabase household sync, Siri/Alexa voice helpers, and offline-capable PWA support.</li></ul></div></main></body></html>`);
});

async function requireFamilyAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ error: "Missing authorization token." });
    }
    const token = match[1].trim();
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const cached = authCache.get(tokenHash);
    if (cached && Date.now() - cached.at < 60_000) {
      req.user = cached.user;
      return next();
    }

    const r = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!r.ok) {
      return res.status(401).json({ error: "Invalid or expired session." });
    }
    const user = await r.json();
    const email = String(user?.email || "").trim().toLowerCase();
    let allowed = ALLOWED_EMAILS.includes(email);
    if (!allowed && email) {
      const invited = await getDynamicFamilyEmails(token);
      allowed = invited.includes(email);
    }
    if (!allowed) {
      return res.status(403).json({
        error: "Access Denied: This app is private to the family.",
      });
    }
    const info = {
      id: user.id,
      email,
      name: user.user_metadata?.full_name || user.user_metadata?.name || email,
    };
    authCache.set(tokenHash, { user: info, at: Date.now() });
    req.user = info;
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Could not verify session." });
  }
}

function isPrivateIpv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIp(addr) {
  const clean = String(addr || "").trim().toLowerCase();
  if (!clean) return true;
  if (net.isIPv4(clean)) return isPrivateIpv4(clean);
  if (net.isIPv6(clean)) {
    if (clean === "::" || clean === "::1") return true;
    const mapped = clean.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIpv4(mapped[1]);
    if (/^(fc|fd|fe8|fe9|fea|feb|ff)/.test(clean)) return true;
    return false;
  }
  return true;
}

async function validatePublicUrl(raw) {
  let u;
  try {
    u = new URL(String(raw || "").trim());
  } catch {
    throw new Error("Please enter a valid recipe URL starting with https://");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("Only http:// and https:// recipe links are supported.");
  }
  if (u.username || u.password) {
    throw new Error("Recipe links cannot contain embedded credentials.");
  }
  if (u.port && u.port !== "80" && u.port !== "443") {
    throw new Error("Non-standard URL ports are not supported.");
  }
  const host = u.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
    throw new Error("Private or local network URLs are not allowed.");
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private IP addresses are not allowed.");
    return u;
  }
  const addrs = await dns.lookup(host, { all: true }).catch(() => []);
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
    throw new Error("Could not safely resolve that website address.");
  }
  return u;
}

const KNOWN_PUBLISHERS = {
  "recipetineats.com": "RecipeTin Eats",
  "panlasangpinoy.com": "Panlasang Pinoy",
  "marionskitchen.com": "Marion's Kitchen",
  "bbcgoodfood.com": "BBC Good Food",
  "seriouseats.com": "Serious Eats",
  "allrecipes.com": "Allrecipes",
  "kawalingpinoy.com": "Kawaling Pinoy",
  "yummy.ph": "Yummy.ph",
  "justonecookbook.com": "Just One Cookbook",
  "thewoksoflife.com": "The Woks of Life",
  "maangchi.com": "Maangchi",
  "hot-thai-kitchen.com": "Hot Thai Kitchen",
  "nytcooking.com": "NYT Cooking",
  "budgetbytes.com": "Budget Bytes",
};

function publisherNameFromHost(hostname, ogSite = "") {
  const cleanHost = String(hostname || "").toLowerCase().replace(/^www\./, "");
  for (const [domain, label] of Object.entries(KNOWN_PUBLISHERS)) {
    if (cleanHost === domain || cleanHost.endsWith("." + domain)) return label;
  }
  const site = decodeHtmlEntities(ogSite || "").trim();
  if (site && site.length <= 42) return site;
  const base = cleanHost.split(".")[0] || cleanHost;
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "Original Source";
}

function decodeHtmlEntities(str = "") {
  const named = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    ndash: "-",
    mdash: "-",
    frac12: "1/2",
    frac14: "1/4",
    frac34: "3/4",
    frac13: "1/3",
    frac23: "2/3",
    frac18: "1/8",
    deg: "°",
  };
  return String(str || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z0-9]+);/gi, (m, code) => {
      const low = code.toLowerCase();
      if (named[low]) return named[low];
      if (low.startsWith("#x")) {
        const cp = parseInt(low.slice(2), 16);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
      }
      if (low.startsWith("#")) {
        const cp = parseInt(low.slice(1), 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
      }
      return m;
    })
    .replace(/[\u00BC-\u00BE\u2150-\u215E]/g, (ch) => ({
      "¼": " 1/4 ", "½": " 1/2 ", "¾": " 3/4 ", "⅓": " 1/3 ", "⅔": " 2/3 ",
      "⅕": " 1/5 ", "⅖": " 2/5 ", "⅗": " 3/5 ", "⅘": " 4/5 ", "⅙": " 1/6 ",
      "⅚": " 5/6 ", "⅛": " 1/8 ", "⅜": " 3/8 ", "⅝": " 5/8 ", "⅞": " 7/8 ",
    }[ch] || ch))
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchSafeHtml(rawUrl) {
  let current = await validatePublicUrl(rawUrl);
  const fetchHeaders = {
    "User-Agent": "Mozilla/5.0 (compatible; MealyRecipeClipper/1.1; +https://mealy.app)",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
  };
  for (let hop = 0; hop <= 3; hop++) {
    const resp = await fetch(current.toString(), {
      method: "GET",
      headers: fetchHeaders,
      redirect: "manual",
      signal: AbortSignal.timeout(9000),
    });
    if (resp.status >= 300 && resp.status < 400 && resp.headers.get("location")) {
      const nextUrl = new URL(resp.headers.get("location"), current).toString();
      current = await validatePublicUrl(nextUrl);
      continue;
    }
    if (!resp.ok) {
      return { ok: false, status: resp.status, finalUrl: current.toString(), html: "" };
    }
    const ct = String(resp.headers.get("content-type") || "").toLowerCase();
    if (ct && !ct.includes("html") && !ct.includes("xml") && !ct.includes("text")) {
      return { ok: false, status: 415, finalUrl: current.toString(), html: "" };
    }
    const reader = resp.body?.getReader?.();
    if (!reader) {
      const text = await resp.text();
      return { ok: true, status: resp.status, finalUrl: current.toString(), html: text.slice(0, 2_000_000) };
    }
    const chunks = [];
    let total = 0;
    const MAX_BYTES = 2_000_000;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) {
        chunks.push(value.subarray(0, Math.max(0, value.byteLength - (total - MAX_BYTES))));
        await reader.cancel().catch(() => {});
        break;
      }
      chunks.push(value);
    }
    const html = Buffer.concat(chunks).toString("utf8");
    return { ok: true, status: resp.status, finalUrl: current.toString(), html };
  }
  return { ok: false, status: 310, finalUrl: current.toString(), html: "" };
}

function findRecipeNode(obj) {
  if (!obj || typeof obj !== "object") return null;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const hit = findRecipeNode(item);
      if (hit) return hit;
    }
    return null;
  }
  const t = obj["@type"];
  const types = Array.isArray(t) ? t : [t];
  if (types.some((v) => typeof v === "string" && v.toLowerCase() === "recipe")) {
    return obj;
  }
  if (Array.isArray(obj["@graph"])) {
    const hit = findRecipeNode(obj["@graph"]);
    if (hit) return hit;
  }
  if (obj.mainEntity) {
    const hit = findRecipeNode(obj.mainEntity);
    if (hit) return hit;
  }
  return null;
}

function extractRecipeMetadata(html) {
  const ogSiteMatch = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i);
  const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogSite = ogSiteMatch ? ogSiteMatch[1] : "";

  const scriptRe = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let recipe = null;
  while ((match = scriptRe.exec(html)) !== null) {
    const rawJson = match[1].trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson);
      const found = findRecipeNode(parsed);
      if (found) {
        recipe = found;
        break;
      }
    } catch {
      // Try cleaning control chars
      try {
        const cleaned = rawJson.replace(/[\u0000-\u001F]+/g, " ");
        const found = findRecipeNode(JSON.parse(cleaned));
        if (found) {
          recipe = found;
          break;
        }
      } catch {
        // Ignore malformed script blocks
      }
    }
  }

  let ingredients = [];
  if (recipe) {
    const rawIng = recipe.recipeIngredient || recipe.ingredients || [];
    ingredients = (Array.isArray(rawIng) ? rawIng : [rawIng])
      .map((x) => decodeHtmlEntities(typeof x === "string" ? x : x?.text || x?.name || ""))
      .filter(Boolean);
  }
  if (!ingredients.length) {
    const microRe = /itemprop=["'](?:recipeIngredient|ingredients)["'][^>]*>([\s\S]*?)<\/(?:li|span|p|div)>/gi;
    let m2;
    while ((m2 = microRe.exec(html)) !== null) {
      const txt = decodeHtmlEntities(m2[1]);
      if (txt) ingredients.push(txt);
    }
  }

  const rawName = (recipe && typeof recipe.name === "string" && recipe.name)
    || (ogTitleMatch && ogTitleMatch[1])
    || (titleMatch && titleMatch[1])
    || "";
  const cleanName = decodeHtmlEntities(rawName)
    .replace(/\s*[|\-–—]\s*(RecipeTin Eats|Panlasang Pinoy|Marion'?s Kitchen|BBC Good Food|Good Food|Allrecipes|Serious Eats|Yummy\.ph).*$/i, "")
    .trim();

  return {
    name: cleanName,
    ogSite,
    cuisine: recipe?.recipeCuisine || "",
    category: recipe?.recipeCategory || "",
    totalTime: recipe?.totalTime || "",
    prepTime: recipe?.prepTime || "",
    cookTime: recipe?.cookTime || "",
    recipeYield: recipe?.recipeYield || "",
    ingredients,
  };
}

function parseIsoDuration(val) {
  if (!val) return 0;
  const s = String(val).trim().toUpperCase();
  const m = s.match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/);
  if (m && (m[1] || m[2] || m[3])) {
    return (Number(m[1] || 0) * 1440) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
  }
  const num = s.match(/(\d+)\s*(?:min|m\b)/i);
  return num ? Number(num[1]) : 0;
}

function parseServings(val) {
  const flat = Array.isArray(val) ? val.join(" ") : String(val || "");
  const m = flat.match(/\b(\d{1,2})\b/);
  const n = m ? Number(m[1]) : 0;
  return n >= 1 && n <= 24 ? n : 2;
}

function parseLeadingNumber(str) {
  const s = str.trim();
  // Mixed fraction e.g. "1 1/2"
  let m = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)/);
  if (m && Number(m[3])) {
    return { val: Number(m[1]) + Number(m[2]) / Number(m[3]), rest: s.slice(m[0].length).trim() };
  }
  // Simple fraction e.g. "1/2"
  m = s.match(/^(\d+)\s*\/\s*(\d+)/);
  if (m && Number(m[2])) {
    return { val: Number(m[1]) / Number(m[2]), rest: s.slice(m[0].length).trim() };
  }
  // Range e.g. "2-3" or "2 to 3"
  m = s.match(/^(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/i);
  if (m) {
    return { val: (Number(m[1]) + Number(m[2])) / 2, rest: s.slice(m[0].length).trim() };
  }
  // Plain decimal/integer
  m = s.match(/^(\d+(?:\.\d+)?)/);
  if (m) {
    return { val: Number(m[1]), rest: s.slice(m[0].length).trim() };
  }
  return { val: null, rest: s };
}

const UNIT_NORM_MAP = {
  g: "g", gm: "g", gms: "g", gram: "g", grams: "g",
  kg: "kg", kgs: "kg", kilo: "kg", kilos: "kg", kilogram: "kg", kilograms: "kg",
  oz: "oz", ounce: "oz", ounces: "oz",
  lb: "lb", lbs: "lb", pound: "lb", pounds: "lb",
  ml: "ml", milliliter: "ml", milliliters: "ml", millilitre: "ml", millilitres: "ml",
  l: "l", liter: "l", liters: "l", litre: "l", litres: "l",
  tbsp: "tbsp", tbs: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp",
  tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp",
  cup: "cup", cups: "cup", c: "cup",
  clove: "cloves", cloves: "cloves",
  bunch: "bunch", bunches: "bunch",
  can: "can", cans: "can", tin: "can", tins: "can",
  pack: "pack", packs: "pack", packet: "pack", packets: "pack", pkg: "pack",
  jar: "jar", jars: "jar",
  bottle: "bottle", bottles: "bottle",
  slice: "slices", slices: "slices",
  stalk: "stalks", stalks: "stalks", sprig: "stalks", sprigs: "stalks",
  head: "head", heads: "head",
  thumb: "thumb", thumbs: "thumb",
  piece: "pcs", pieces: "pcs", pc: "pcs", pcs: "pcs",
  fillet: "pcs", fillets: "pcs", breast: "pcs", breasts: "pcs", thigh: "pcs", thighs: "pcs",
};

function classifyCategory(name = "") {
  const t = name.toLowerCase();
  if (/(salmon|tuna|bangus|tilapia|fish|shrimp|prawn|squid|calamari|mussel|clam|crab|scallop|anchov|sardine|dory|cod|mackerel)/.test(t)) return "S";
  if (/(chicken|beef|pork|bacon|ham|sausage|ground meat|sirloin|rib|belly|liver|steak|lamb|turkey|duck|chorizo|hotdog|longganisa)/.test(t)) return "M";
  if (/(egg|milk|cream|butter|cheese|parmesan|mozzarella|cheddar|yogurt|tofu|ricotta|paneer|sour cream)/.test(t)) return "D";
  if (/(bread|bun|pita|tortilla|baguette|wrap|crouton|panko|breadcrumb|roll|naan)/.test(t)) return "B";
  if (/(garlic|onion|shallot|tomato|potato|carrot|celery|kangkong|spinach|pechay|bok choy|cabbage|lettuce|broccoli|cauliflower|radish|sayote|squash|kalabasa|eggplant|okra|sitaw|bean|pea|pepper|chili|siling|ginger|lemon|lime|calamansi|cilantro|parsley|basil|mint|scallion|spring onion|cucumber|mushroom|corn|avocado|mango|pineapple|malunggay|zucchini|asparagus|leek|chive)/.test(t)) return "P";
  return "K";
}

function estimatePhpCost(name, qty, unit, cat) {
  const n = name.toLowerCase();
  const q = Number(qty) || 1;
  if (cat === "M") {
    const rate = /beef|steak|sirloin|rib|lamb/.test(n) ? 0.5 : /pork|bacon/.test(n) ? 0.34 : 0.26;
    if (unit === "g") return Math.max(20, Math.round(q * rate));
    return Math.max(35, Math.round(q * 65));
  }
  if (cat === "S") {
    const rate = /salmon/.test(n) ? 0.95 : /shrimp|prawn/.test(n) ? 0.55 : 0.4;
    if (unit === "g") return Math.max(25, Math.round(q * rate));
    return Math.max(40, Math.round(q * 75));
  }
  if (cat === "D") {
    if (unit === "g") return Math.max(10, Math.round(q * 0.45));
    if (unit === "ml") return Math.max(8, Math.round(q * 0.14));
    return Math.max(10, Math.round(q * 12));
  }
  if (cat === "P") {
    if (unit === "g") return Math.max(8, Math.round(q * 0.14));
    if (unit === "cloves") return Math.max(3, Math.round(q * 2));
    if (unit === "bunch" || unit === "head") return Math.max(18, Math.round(q * 25));
    return Math.max(8, Math.round(q * 15));
  }
  if (cat === "B") return Math.max(15, Math.round(q * 12));
  if (unit === "can" || unit === "pack" || unit === "jar") return Math.max(20, Math.round(q * 38));
  if (unit === "tbsp") return Math.max(3, Math.round(q * 4));
  if (unit === "tsp") return Math.max(2, Math.round(q * 2));
  if (unit === "cup") return Math.max(10, Math.round(q * 18));
  if (unit === "g" || unit === "ml") return Math.max(5, Math.round(q * 0.08));
  return Math.max(5, Math.round(q * 10));
}

function matchKnownName(rawName, knownNames = []) {
  const clean = String(rawName || "").trim();
  if (!clean || !Array.isArray(knownNames) || !knownNames.length) return clean;
  const low = clean.toLowerCase();
  const exact = knownNames.find((k) => k.toLowerCase() === low);
  if (exact) return exact;
  const singular = low.replace(/ies$/, "y").replace(/es$/, "").replace(/s$/, "");
  const singHit = knownNames.find((k) => {
    const kl = k.toLowerCase();
    return kl === singular || kl.replace(/ies$/, "y").replace(/es$/, "").replace(/s$/, "") === singular;
  });
  if (singHit) return singHit;
  // Prefer longest known ingredient fully contained as whole word(s) inside product/ingredient string
  const sorted = [...knownNames].filter((k) => k.length >= 4).sort((a, b) => b.length - a.length);
  for (const k of sorted) {
    const esc = k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|\\b)${esc}(?:\\b|$)`, "i").test(low)) {
      return k;
    }
  }
  return clean;
}

function roundNiceQty(q, unit) {
  if (!(q > 0)) return 1;
  if (unit === "g" || unit === "ml") {
    if (q >= 50) return Math.round(q / 5) * 5;
    return Math.max(5, Math.round(q));
  }
  if (q < 1) return Math.max(0.25, Math.round(q * 4) / 4);
  if (q < 10) return Math.round(q * 2) / 2;
  return Math.round(q);
}

function parseIngredientLine(rawLine, scale = 1, knownNames = []) {
  let s = decodeHtmlEntities(rawLine)
    .replace(/^[\u2022\-*•▪︎]+\s*/, "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return null;
  if (/^(for the |to serve|optional:|marinade:|sauce:|garnish:|topping:)/i.test(s) && !/\d/.test(s)) return null;
  if (/^(salt|black pepper|salt and (black )?pepper|water|ice|cooking oil|vegetable oil|neutral oil)\b/i.test(s) && !/^\d/.test(s)) {
    return null;
  }

  // Handle dual metric/imperial lines like "500g / 1 lb chicken thighs" or "1 lb / 500 g chicken"
  const dualMetricFirst = s.match(/^(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\s*\/\s*\d+(?:\.\d+|\s+\d+\/\d+)?\s*(?:lb|lbs|oz|cups?|fl\s*oz)\b(.*)$/i);
  if (dualMetricFirst) {
    s = `${dualMetricFirst[1]} ${dualMetricFirst[2]} ${dualMetricFirst[3]}`.trim();
  } else {
    const dualImperialFirst = s.match(/^\d+(?:\.\d+|\s+\d+\/\d+)?\s*(?:lb|lbs|oz)\s*\/\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b(.*)$/i);
    if (dualImperialFirst) {
      s = `${dualImperialFirst[1]} ${dualImperialFirst[2]} ${dualImperialFirst[3]}`.trim();
    }
  }

  const parsedNum = parseLeadingNumber(s);
  let qty = parsedNum.val;
  let rest = parsedNum.rest;
  let unit = "";

  if (qty != null) {
    // Check leading unit word
    const uMatch = rest.match(/^([a-zA-Z]+)\.?(?:\s+|$)(.*)$/);
    if (uMatch) {
      const candidate = uMatch[1].toLowerCase();
      if (UNIT_NORM_MAP[candidate]) {
        unit = UNIT_NORM_MAP[candidate];
        rest = uMatch[2].trim();
      }
    }
    // Check "x 400g can" style
    const packSz = rest.match(/^x\s*(\d+(?:\.\d+)?)\s*(g|ml|kg|l)\s*(.*)$/i);
    if (packSz) {
      qty = qty * Number(packSz[1]);
      unit = UNIT_NORM_MAP[packSz[2].toLowerCase()] || packSz[2].toLowerCase();
      rest = packSz[3].trim();
    }
  } else {
    qty = 1;
  }

  rest = rest
    .replace(/^of\s+/i, "")
    .replace(/,\s*(finely|roughly|thinly|thickly|freshly|lightly|coarsely|peeled|deveined|minced|chopped|diced|sliced|grated|crushed|shredded|cut into|trimmed|boneless|skinless|beaten|divided|to taste|optional|for serving|for garnish|plus more|at room temp).*$/i, "")
    .replace(/\b(optional|to taste|for serving|for garnish)\b.*$/i, "")
    .replace(/\s*,\s*$/, "")
    .trim();

  if (!rest || rest.length < 2) return null;
  if (/^(salt|pepper|black pepper|kosher salt|sea salt|water|cooking oil)$/i.test(rest)) return null;

  // Convert imperial and kg/l to Mealy base units
  let scaledQty = qty * scale;
  if (unit === "kg") { scaledQty *= 1000; unit = "g"; }
  else if (unit === "l") { scaledQty *= 1000; unit = "ml"; }
  else if (unit === "lb") { scaledQty *= 454; unit = "g"; }
  else if (unit === "oz") { scaledQty *= 28.35; unit = "g"; }

  if (!unit) {
    if (/garlic/i.test(rest)) unit = "cloves";
    else if (/kangkong|spinach|cilantro|parsley|scallion|spring onion|basil|malunggay/i.test(rest)) unit = "bunch";
    else if (/ginger/i.test(rest)) unit = "thumb";
    else unit = "pcs";
  }

  const matchedName = matchKnownName(rest, knownNames);
  const finalName = matchedName.charAt(0).toUpperCase() + matchedName.slice(1);
  const finalQty = roundNiceQty(scaledQty, unit);
  const cat = classifyCategory(finalName);
  const cost = estimatePhpCost(finalName, finalQty, unit, cat);
  return [finalName, finalQty, unit, cost, cat];
}

function inferProtein(name = "", ingredients = []) {
  const title = name.toLowerCase();
  const ingText = ingredients.map((x) => x[0]).join(" ").toLowerCase();
  const check = (text) => {
    if (/(salmon|tuna|bangus|tilapia|fish|shrimp|prawn|squid|seafood|crab|clam|mussel|calamari)/.test(text)) return "Seafood";
    if (/(beef|steak|sirloin|brisket|short rib|bulgogi|bistek|oxtail|corned beef)/.test(text)) return "Beef";
    if (/(pork|bacon|liempo|lechon|ham|chorizo|ribs|belly|tocino|sisig|dinuguan|menudo)/.test(text)) return "Pork";
    if (/(chicken|manok|tinola|katsu|teriyaki chicken|inasal)/.test(text)) return "Chicken";
    return null;
  };
  return check(title) || check(ingText) || "Vegetable";
}

function inferCuisine(rawCuisine, name = "", host = "") {
  const flat = (Array.isArray(rawCuisine) ? rawCuisine.join(" ") : String(rawCuisine || "")) + " " + name + " " + host;
  const t = flat.toLowerCase();
  if (/filipino|pinoy|panlasang|sinigang|adobo|tinola|kare|caldereta|menudo|bistek|sisig|pancit|lumpia|pininyahan|bangus|afritada|mechado|nilaga|bulalo/.test(t)) return "Filipino";
  if (/japanese|teriyaki|katsu|ramen|udon|gyudon|oyakodon|miso|tonkatsu|yakisoba|karaage/.test(t)) return "Japanese";
  if (/korean|kimchi|bulgogi|bibimbap|gochujang|japchae|tteokbokki|samgyeopsal/.test(t)) return "Korean";
  if (/thai|pad thai|tom yum|green curry|red curry|basil chicken|pad kra pao|massaman/.test(t)) return "Thai";
  if (/chinese|stir[- ]?fry|kung pao|mapo|fried rice|chow mein|dumpling|sweet and sour|char siu|cantonese|szechuan|sichuan/.test(t)) return "Chinese";
  if (/italian|pasta|spaghetti|lasagna|carbonara|risotto|pesto|bolognese|alfredo|penne|gnocchi|parmigiana/.test(t)) return "Italian";
  if (/mexican|taco|burrito|quesadilla|enchilada|fajita|carnitas|salsa/.test(t)) return "Mexican";
  if (/indian|tikka|masala|butter chicken|biryani|dal|vindaloo|korma|curry/.test(t)) return "Indian";
  if (/vietnamese|pho|banh mi|bun cha|nuoc cham/.test(t)) return "Vietnamese";
  if (/mediterranean|greek|shawarma|falafel|hummus|tzatziki|gyros/.test(t)) return "Mediterranean";
  if (/british|american|western|french|roast|pie|burger|steak|bbq/.test(t)) return "Western";
  return "Other";
}

app.post("/api/recipes/import-url", requireFamilyAuth, async (req, res) => {
  try {
    const { url = "", knownNames = [] } = req.body || {};
    const trimmed = String(url || "").trim();
    if (!trimmed) {
      return res.status(400).json({ error: "Please paste a recipe URL." });
    }

    let validated;
    try {
      validated = await validatePublicUrl(trimmed);
    } catch (e) {
      return res.status(400).json({ error: e.message || "Invalid recipe URL." });
    }

    const fallbackPub = publisherNameFromHost(validated.hostname);
    let fetched;
    try {
      fetched = await fetchSafeHtml(validated.toString());
    } catch (e) {
      return res.json({
        ok: false,
        blocked: true,
        src: validated.toString(),
        srcName: fallbackPub,
        error: `Couldn't connect to ${fallbackPub}. Paste the ingredients manually below to save this recipe with its link.`,
      });
    }

    const finalHost = new URL(fetched.finalUrl).hostname;
    if (!fetched.ok || !fetched.html) {
      const pub = publisherNameFromHost(finalHost);
      return res.json({
        ok: false,
        blocked: true,
        src: fetched.finalUrl,
        srcName: pub,
        error: `${pub} blocked automated fetching (HTTP ${fetched.status}). Paste the ingredient lines below to import cleanly with the link attached.`,
      });
    }

    const meta = extractRecipeMetadata(fetched.html);
    const srcName = publisherNameFromHost(finalHost, meta.ogSite);

    if (!meta.ingredients.length) {
      return res.json({
        ok: false,
        blocked: false,
        src: fetched.finalUrl,
        srcName,
        name: meta.name || "",
        error: `Found the page on ${srcName}, but no structured recipe ingredients were detected. Paste the ingredient list below to finish adding it.`,
      });
    }

    const sourceServings = parseServings(meta.recipeYield);
    const scaleTo2 = 2 / sourceServings;
    const parsedIngs = meta.ingredients
      .map((line) => parseIngredientLine(line, scaleTo2, knownNames))
      .filter(Boolean);

    const totalMins = parseIsoDuration(meta.totalTime)
      || (parseIsoDuration(meta.prepTime) + parseIsoDuration(meta.cookTime))
      || 30;
    const cookMinutes = Math.min(240, Math.max(5, totalMins));
    const dishName = meta.name || `Recipe from ${srcName}`;
    const protein = inferProtein(dishName, parsedIngs);
    const cuisine = inferCuisine(meta.cuisine, dishName, finalHost);

    // Strictly factual data only: NO copied publisher instructions, NO publisher photo URLs.
    return res.json({
      ok: true,
      recipe: {
        n: dishName,
        c: cuisine,
        p: protein,
        t: cookMinutes,
        sourceServings,
        src: fetched.finalUrl,
        srcName,
        i: parsedIngs,
        s: [],
      },
    });
  } catch {
    return res.status(502).json({ error: "Could not read that recipe link right now. Try pasting the ingredients manually." });
  }
});

function parseQtyStr(raw = "") {
  const m = String(raw || "").match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|pcs?|packs?|cans?|bottles?|jars?|slices?)\b/i);
  if (!m) return { q: 1, u: "pack" };
  let q = Number(m[1]) || 1;
  let u = m[2].toLowerCase();
  if (u === "kg") { q *= 1000; u = "g"; }
  else if (u === "l") { q *= 1000; u = "ml"; }
  else if (u === "pc") u = "pcs";
  else if (u === "pack" || u === "packs") u = "pack";
  else if (u === "can" || u === "cans") u = "can";
  else if (u === "bottle" || u === "bottles") u = "bottle";
  else if (u === "jar" || u === "jars") u = "jar";
  else if (u === "slice" || u === "slices") u = "slices";
  return { q, u };
}

function inferZoneAndShelf(text = "") {
  const t = String(text || "").toLowerCase();
  if (/frozen|ice cream|dumpling|edamame|nugget/.test(t)) return { z: "freezer", sl: "long" };
  if (/egg|milk|cream|yogurt|cheese|butter|tofu|kimchi|chicken|beef|pork|salmon|shrimp|fish|bacon|tomato|onion|garlic|lettuce|cabbage|spinach|broccoli|carrot|potato|pepper|avocado|mango|lemon|cucumber|herb|mushroom|bread|tortilla|pita/.test(t)) {
    const z = /bread|tortilla|pita|onion|garlic|potato/.test(t) ? "pantry" : "fridge";
    const sl = /butter|cheese|kimchi|potato|garlic|onion/.test(t) ? "long" : "short";
    return { z, sl };
  }
  return { z: "pantry", sl: "long" };
}

async function fetchOpenFoodFacts(code) {
  try {
    const r = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_en,generic_name,quantity,brands,categories_tags`,
      { headers: WIKI_HEADERS, signal: AbortSignal.timeout(5000) }
    );
    if (!r.ok) return null;
    const data = await r.json();
    if (!data || data.status !== 1 || !data.product) return null;
    return data.product;
  } catch {
    return null;
  }
}

app.post("/api/pantry/barcode", requireFamilyAuth, async (req, res) => {
  try {
    const { code = "", knownNames = [] } = req.body || {};
    const cleanCode = String(code || "").replace(/[^0-9A-Za-z-]/g, "").trim();
    if (!cleanCode) {
      return res.status(400).json({ error: "Barcode number is required." });
    }

    const off = await fetchOpenFoodFacts(cleanCode);
    if (!off) {
      return res.json({
        found: false,
        code: cleanCode,
        error: "Product not found in Open Food Facts. Enter the item name below to add it.",
      });
    }

    const rawName = String(off.product_name_en || off.product_name || off.generic_name || "").trim();
    const matchedName = matchKnownName(rawName, knownNames);
    const qtyParsed = parseQtyStr(off.quantity || "");
    const inf = inferZoneAndShelf(`${matchedName} ${rawName} ${(off.categories_tags || []).join(" ")}`);
    const isBottledCondiment = /(soy sauce|oyster sauce|fish sauce|hoisin|ketchup|sesame oil|olive oil|cooking oil|vinegar|worcestershire|teriyaki|hot sauce|patis|toyo)/i.test(matchedName);

    const item = {
      n: matchedName || `Item ${cleanCode}`,
      brand: String(off.brands || "").split(",")[0].trim(),
      q: isBottledCondiment && (qtyParsed.u === "ml" || qtyParsed.u === "g") ? 1 : qtyParsed.q,
      u: isBottledCondiment && (qtyParsed.u === "ml" || qtyParsed.u === "g") ? "bottle" : qtyParsed.u,
      z: inf.z,
      sl: inf.sl,
      exp: "",
    };

    return res.json({ found: true, code: cleanCode, item });
  } catch {
    return res.status(502).json({ error: "Barcode lookup failed. Please try again or enter the item manually." });
  }
});

const WIKI_HEADERS = { "User-Agent": "MealyDinnerPlanner/1.1 (https://github.com/rinisrael/mealy)" };
const BAD_IMG_RE = /(logo|icon|flag|map|diagram|coat_of_arms|signature|chart|graph|silhouette|emblem|banner|placeholder|illustration|drawing|sketch|clipart|clip_art|cartoon|vector|infographic|nutrition|schematic|engraving|watercolor|painting|artwork|botanical|herbarium|lithograph|woodcut|botany|flora|stamp|coin|poster|packaging|plate_|figure_|comic|emoji|hand[-_]?drawn|rendering|pixel|coronavirus|pandemic|landmark|school_children|church|building|street|plaza|festival|portrait|statue|bridge|highway|hospital|municipality|hall|park|cathedral)/i;

const CURATED_DISH_PHOTOS = {
  "sinigang na salmon": {
    url: "/assets/sinigang-na-salmon.jpg",
    sourceUrl: "",
    title: "Sinigang na Salmon",
  },
  "salmon sinigang": {
    url: "/assets/sinigang-na-salmon.jpg",
    sourceUrl: "",
    title: "Sinigang na Salmon",
  },
};

const DISH_QUERY_HINTS = {
  "sinigang na tuna": ["Tuna Sinigang", "Sinigang"],
  "tuna sinigang": ["Tuna Sinigang", "Sinigang"],
  "sinigang na bangus": ["Sinigang na Bangus", "Sinigang"],
  "bangus sinigang": ["Sinigang na Bangus", "Sinigang"],
  "sinigang na pork": ["Pork Sinigang", "Sinigang na baboy", "Sinigang"],
  "pork sinigang": ["Pork Sinigang", "Sinigang na baboy", "Sinigang"],
  "sinigang na baboy": ["Sinigang na baboy", "Pork Sinigang", "Sinigang"],
  "sinigang na shrimp": ["Sinigang na hipon", "Shrimp Sinigang", "Sinigang"],
  "shrimp sinigang": ["Sinigang na hipon", "Shrimp Sinigang", "Sinigang"],
  "sinigang na hipon": ["Sinigang na hipon", "Sinigang"],
  "sinigang na beef": ["Sinigang na baka", "Sinigang"],
  "beef sinigang": ["Sinigang na baka", "Sinigang"],
  "sinigang na baka": ["Sinigang na baka", "Sinigang"],
  "chicken tinola": ["Tinola", "Chicken tinola"],
  "bistek tagalog with mashed potato": ["Bistek", "Bistek Tagalog"],
  "ginataang kalabasa with tofu": ["Ginataang kalabasa", "Ginataan"],
  "adobong atay ng manok": ["Philippine adobo", "Chicken adobo"],
  "malapot na pininyahang manok": ["Pininyahang manok", "Pineapple chicken"],
  "pork katsu with cabbage slaw": ["Tonkatsu", "Pork katsu"],
  "thai basil beef with fried egg": ["Pad krapow", "Thai basil beef"],
  "beef bulgogi with kimchi": ["Bulgogi", "Beef bulgogi"],
  "aglio e olio with shrimp": ["Spaghetti aglio e olio", "Garlic shrimp pasta"],
  "garlic butter shrimp pasta": ["Garlic shrimp pasta", "Shrimp scampi"],
  "creamy mushroom pasta": ["Mushroom pasta", "Fettuccine Alfredo"],
  "tofu and veggie stir-fry noodles": ["Chow mein", "Vegetable stir fry noodles"],
  "steamed lemongrass-lime fish": ["Steamed fish", "Thai steamed fish"],
  "no-bake lasagna": ["Lasagna", "Beef lasagna"],
  "chinese beef stir fry with pechay": ["Beef stir fry", "Chinese beef stir fry"],
};

const MEALDB_CATEGORY_BY_PROTEIN = {
  chicken: "Chicken",
  beef: "Beef",
  pork: "Pork",
  seafood: "Seafood",
  vegetable: "Vegetarian",
  dessert: "Dessert",
};

const MEALDB_AREA_BY_CUISINE = {
  filipino: "Filipino",
  japanese: "Japanese",
  korean: "Korean",
  thai: "Thai",
  chinese: "Chinese",
  italian: "Italian",
  mexican: "Mexican",
  indian: "Indian",
  vietnamese: "Vietnamese",
  mediterranean: "Greek",
  "middle eastern": "Egyptian",
  american: "American",
  western: "British",
};

const mealDbCatCache = new Map();

function validWebImg(url, mime = "", title = "") {
  if (typeof url !== "string" || (!url.startsWith("https://") && !url.startsWith("/assets/"))) return false;
  if (BAD_IMG_RE.test(url) || BAD_IMG_RE.test(title)) return false;
  if (mime && !/^image\/(jpeg|jpg|png|webp)$/i.test(mime)) return false;
  if (!mime && !/\.(jpe?g|png|webp)(\?|$)/i.test(url)) return false;
  return true;
}

const isPhotoExt = (url) => /\.(jpe?g|webp)(\?|$)/i.test(url) ? 0 : 1;

function scoreTitleMatch(title, dishWords) {
  const t = String(title || "").toLowerCase();
  let score = 0;
  for (const w of dishWords) {
    if (w.length >= 3 && t.includes(w)) score += 10;
  }
  if (/vegetables_recipes_needed|ingredients|raw/i.test(t)) score -= 12;
  if (/^\d{3,}/.test(t)) score -= 4;
  return score;
}

async function searchTheMealDBImages(query) {
  const clean = String(query || "").trim();
  if (!clean || clean.length < 2) return [];
  try {
    const r = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(clean)}`,
      { headers: WIKI_HEADERS, signal: AbortSignal.timeout(4000) }
    );
    if (!r.ok) return [];
    const data = await r.json();
    const meals = Array.isArray(data?.meals) ? data.meals : [];
    return meals
      .filter((m) => validWebImg(m?.strMealThumb, "", m?.strMeal || ""))
      .slice(0, 6)
      .map((m) => ({
        url: m.strMealThumb,
        sourceUrl: m.strSource && /^https?:\/\//i.test(m.strSource) ? m.strSource : `https://www.themealdb.com/meal/${m.idMeal}`,
        title: m.strMeal || clean,
      }));
  } catch {
    return [];
  }
}

async function getMealDBCategoryFallback(protein = "") {
  const cat = MEALDB_CATEGORY_BY_PROTEIN[String(protein || "").toLowerCase()] || "Chicken";
  const cached = mealDbCatCache.get(cat);
  if (cached && Date.now() - cached.at < 60 * 60_000) return cached.items;
  try {
    const r = await fetch(
      `https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(cat)}`,
      { headers: WIKI_HEADERS, signal: AbortSignal.timeout(4000) }
    );
    if (!r.ok) return [];
    const data = await r.json();
    const items = (Array.isArray(data?.meals) ? data.meals : [])
      .filter((m) => validWebImg(m?.strMealThumb, "", m?.strMeal || ""))
      .slice(0, 20)
      .map((m) => ({
        url: m.strMealThumb,
        sourceUrl: `https://www.themealdb.com/meal/${m.idMeal}`,
        title: m.strMeal || cat,
      }));
    mealDbCatCache.set(cat, { items, at: Date.now() });
    return items;
  } catch {
    return [];
  }
}

async function searchWikipediaImages(query, thumbSize = 640) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=pageimages|info&piprop=thumbnail&pithumbsize=${thumbSize}&inprop=url&format=json`;
    const r = await fetch(url, { headers: WIKI_HEADERS, signal: AbortSignal.timeout(4500) });
    if (!r.ok) return [];
    const data = await r.json();
    const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
    return pages
      .filter((p) => validWebImg(p?.thumbnail?.source, "", p?.title || ""))
      .map((p) => ({
        url: p.thumbnail.source,
        sourceUrl: p.fullurl || "https://en.wikipedia.org",
        title: p.title || query,
      }))
      .sort((a, b) => isPhotoExt(a.url) - isPhotoExt(b.url));
  } catch {
    return [];
  }
}

async function searchCommonsImages(query, thumbSize = 640) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=10&prop=imageinfo&iiprop=url|mime&iiurlwidth=${thumbSize}&format=json`;
    const r = await fetch(url, { headers: WIKI_HEADERS, signal: AbortSignal.timeout(4500) });
    if (!r.ok) return [];
    const data = await r.json();
    const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
    const out = [];
    for (const p of pages) {
      const ii = p?.imageinfo?.[0];
      const imgUrl = ii?.thumburl || ii?.url;
      const ttl = String(p.title || query).replace(/^File:/, "");
      if (validWebImg(imgUrl, ii?.mime, ttl)) {
        out.push({
          url: imgUrl,
          sourceUrl: ii?.descriptionurl || "https://commons.wikimedia.org",
          title: ttl,
        });
      }
    }
    return out.sort((a, b) => isPhotoExt(a.url) - isPhotoExt(b.url));
  } catch {
    return [];
  }
}

function buildPhotoQueries(name, cuisine) {
  const clean = decodeHtmlEntities(String(name || "")).replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
  const low = clean.toLowerCase();
  const base = clean
    .replace(/\b(with|and|in|on|style|no-bake|quick|easy|homemade|malapot na|fillet|steak|ribs|belly|breast|thighs|short|thin sliced|mashed potato|cabbage slaw|fried egg|kimchi|pechay)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = base.split(" ").filter((w) => w.length > 2 && w.toLowerCase() !== "na");
  const queries = [];
  if (DISH_QUERY_HINTS[low]) queries.push(...DISH_QUERY_HINTS[low]);
  if (DISH_QUERY_HINTS[base.toLowerCase()]) queries.push(...DISH_QUERY_HINTS[base.toLowerCase()]);
  queries.push(clean);
  if (base && base !== clean) queries.push(base);
  if (words.length >= 2) queries.push(words.slice(0, 2).join(" "));
  if (words.length >= 2) queries.push(words.slice(-2).join(" "));
  if (cuisine) queries.push(`${words.slice(0, 2).join(" ") || clean} ${cuisine}`);
  if (words.length >= 1) queries.push(words[words.length - 1]);
  if (words.length >= 1) queries.push(words[0]);
  return [...new Set(queries.filter(Boolean))];
}

async function resolveDishPhotoCandidates(name, cuisine = "", protein = "") {
  const cleanName = decodeHtmlEntities(String(name || "")).trim();
  const lowName = cleanName.toLowerCase().replace(/\s+/g, " ");
  const curated = CURATED_DISH_PHOTOS[lowName];
  if (curated) return [curated];

  const cacheKey = `v2|${lowName}|${cuisine.toLowerCase()}|${protein.toLowerCase()}`;
  const cached = photoCache.get(cacheKey);
  if (cached && cached.items?.length) return cached.items;

  const seen = new Set();
  const collected = [];
  const dishWords = lowName
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !["with", "and", "the", "for", "fillet", "steak"].includes(w));
  const queries = buildPhotoQueries(cleanName, cuisine);

  const pushItems = (arr) => {
    const sorted = [...arr].sort(
      (a, b) => (scoreTitleMatch(b.title, dishWords) - scoreTitleMatch(a.title, dishWords)) || (isPhotoExt(a.url) - isPhotoExt(b.url))
    );
    for (const item of sorted) {
      if (item && item.url && !seen.has(item.url)) {
        seen.add(item.url);
        collected.push(item);
      }
    }
  };

  // 1. Try fast, zero-rate-limit TheMealDB first on top 3 queries in parallel
  const mealDbQueries = queries.slice(0, 4);
  const mealDbRes = await Promise.allSettled(mealDbQueries.map((q) => searchTheMealDBImages(q)));
  const mealDbAll = mealDbRes.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  // Keep TheMealDB hits that share at least one meaningful dish word
  const relevantMealDb = mealDbAll.filter((it) => {
    const t = String(it.title || "").toLowerCase();
    return dishWords.some((w) => t.includes(w));
  });
  pushItems(relevantMealDb.length ? relevantMealDb : mealDbAll.slice(0, 2));

  // 2. Try Wikipedia + Wikimedia Commons for Filipino/specialty dishes not in TheMealDB
  if (collected.length < 3) {
    for (const q of queries.slice(0, 3)) {
      if (collected.length >= 5) break;
      const [wikiRes, commonsRes] = await Promise.allSettled([
        searchWikipediaImages(q),
        searchCommonsImages(q),
      ]);
      const merged = [
        ...(wikiRes.status === "fulfilled" ? wikiRes.value : []),
        ...(commonsRes.status === "fulfilled" ? commonsRes.value : []),
      ];
      pushItems(merged);
    }
  }

  // 3. Guaranteed real food photo fallback from TheMealDB category
  if (!collected.length) {
    const inferredP = protein || inferProtein(cleanName, []);
    const fallback = await getMealDBCategoryFallback(inferredP);
    if (fallback.length) {
      let hash = 0;
      for (let i = 0; i < lowName.length; i++) hash = ((hash << 5) - hash + lowName.charCodeAt(i)) | 0;
      const idx = Math.abs(hash) % fallback.length;
      pushItems([fallback[idx], ...fallback.slice(0, 3)]);
    }
  }

  photoCache.set(cacheKey, { items: collected, at: Date.now() });
  return collected;
}

app.get("/api/dish-photo", requireFamilyAuth, async (req, res) => {
  try {
    const name = String(req.query.name || "").trim();
    const cuisine = String(req.query.cuisine || "").trim();
    const protein = String(req.query.protein || "").trim();
    const offset = Math.max(0, Number(req.query.offset) || 0);
    if (!name) {
      return res.status(400).json({ error: "Dish name is required." });
    }
    const candidates = await resolveDishPhotoCandidates(name, cuisine, protein);
    if (!candidates.length) {
      return res.status(404).json({ error: "No web photo found for this dish." });
    }
    const pick = candidates[offset % candidates.length];
    return res.json({
      url: pick.url,
      sourceUrl: pick.sourceUrl || "",
      title: pick.title || name,
      total: candidates.length,
    });
  } catch {
    return res.status(502).json({ error: "Could not fetch web photo." });
  }
});

app.post("/api/dish-photos", requireFamilyAuth, async (req, res) => {
  try {
    const raw = Array.isArray(req.body?.dishes) ? req.body.dishes : [];
    const dishes = raw
      .filter((d) => d && typeof d.slug === "string" && typeof d.name === "string" && d.name.trim())
      .slice(0, 20);
    const photos = {};
    for (let i = 0; i < dishes.length; i += 5) {
      const batch = dishes.slice(i, i + 5);
      const got = await Promise.all(
        batch.map((d) => resolveDishPhotoCandidates(d.name, d.cuisine || "", d.protein || "").catch(() => []))
      );
      batch.forEach((d, idx) => {
        const pick = got[idx]?.[0];
        if (pick && pick.url) {
          photos[d.slug] = {
            url: pick.url,
            sourceUrl: pick.sourceUrl || "",
            title: pick.title || d.name,
          };
        }
      });
    }
    return res.json({ photos });
  } catch {
    return res.status(502).json({ error: "Could not batch-fetch dish photos." });
  }
});

const DISCOVER_RECIPES = [
  {
    n: "Classic chicken adobo",
    c: "Filipino",
    p: "Chicken",
    t: 40,
    i: [["Chicken thighs", 550, "g", 130, "M"], ["Soy sauce", 4, "tbsp", 12, "K"], ["Garlic", 6, "cloves", 10, "P"], ["Bay leaves", 2, "pcs", 3, "K"], ["Onion", 1, "pc", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Combine chicken, soy sauce, minced garlic, and crushed peppercorns; marinate 15 min.", "Heat 1 tbsp oil and sear chicken pieces 4 min until lightly browned.", "Add marinade, 3 tbsp vinegar, 1/2 cup water, and bay leaves. Bring to a boil without stirring.", "Lower heat, cover, and simmer 25 min until tender and sauce reduces to a glossy glaze. Serve with steamed rice."],
  },
  {
    n: "Garlic butter shrimp",
    c: "Filipino",
    p: "Seafood",
    t: 20,
    i: [["Shrimp", 350, "g", 190, "S"], ["Butter", 40, "g", 25, "D"], ["Garlic", 8, "cloves", 12, "P"], ["Calamansi", 4, "pcs", 8, "P"], ["Spring onion", 1, "bunch", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Clean shrimp and pat dry. Season lightly with salt and pepper.", "Melt butter in a wide skillet over medium heat. Sauté minced garlic 45 sec until golden and fragrant.", "Add shrimp in a single layer and cook 2 min per side until bright pink.", "Squeeze calamansi juice, toss with chopped spring onions, and spoon garlic butter over rice."],
  },
  {
    n: "Beef caldereta",
    c: "Filipino",
    p: "Beef",
    t: 60,
    i: [["Beef sirloin", 400, "g", 205, "M"], ["Tomato pasta sauce", 200, "g", 40, "K"], ["Potatoes", 250, "g", 30, "P"], ["Carrots", 1, "pc", 15, "P"], ["Bell pepper", 1, "pc", 35, "P"], ["Liver spread", 2, "tbsp", 18, "K"], ["Cheddar cheese", 40, "g", 20, "D"], ["Garlic", 4, "cloves", 6, "P"], ["Onion", 1, "pc", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Sear cubed beef in 1 tbsp oil until browned; set aside.", "Sauté onion and garlic 2 min, return beef, and add tomato sauce plus 1.5 cups water. Simmer 35–40 min until tender.", "Add cubed potatoes and carrots; cook 10 min.", "Stir in liver spread, bell pepper, and grated cheese; simmer 5 min until rich and thick. Serve with rice."],
  },
  {
    n: "Pork menudo",
    c: "Filipino",
    p: "Pork",
    t: 45,
    i: [["Pork chops", 400, "g", 130, "M"], ["Potatoes", 200, "g", 24, "P"], ["Carrots", 1, "pc", 15, "P"], ["Bell pepper", 1, "pc", 35, "P"], ["Tomato pasta sauce", 200, "g", 40, "K"], ["Soy sauce", 2, "tbsp", 6, "K"], ["Garlic", 4, "cloves", 6, "P"], ["Onion", 1, "pc", 10, "P"], ["Green peas (canned or frozen)", 80, "g", 32, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Cube pork and marinate with soy sauce and pepper 10 min.", "Sauté garlic and onion 2 min, then brown pork 5 min.", "Pour in tomato sauce and 1 cup water. Simmer covered 25 min until tender.", "Add potatoes and carrots for 8 min, then bell pepper and peas for 3 min. Serve over rice."],
  },
  {
    n: "Pancit bihon guisado",
    c: "Filipino",
    p: "Chicken",
    t: 30,
    i: [["Bihon", 200, "g", 35, "K"], ["Chicken breast", 250, "g", 75, "M"], ["Cabbage", 200, "g", 24, "P"], ["Carrots", 1, "pc", 15, "P"], ["Baguio beans", 120, "g", 18, "P"], ["Soy sauce", 3, "tbsp", 9, "K"], ["Oyster sauce", 2, "tbsp", 10, "K"], ["Garlic", 4, "cloves", 6, "P"], ["Onion", 1, "pc", 10, "P"], ["Calamansi", 4, "pcs", 8, "P"]],
    s: ["Soak bihon noodles in warm water 8 min, then drain.", "Sauté garlic, onion, and sliced chicken breast 5 min until cooked.", "Add julienned carrots, Baguio beans, and shredded cabbage; stir-fry 3 min.", "Pour in 1.5 cups water, soy sauce, and oyster sauce. Toss in drained noodles and stir 3–4 min until absorbed. Serve with calamansi."],
  },
  {
    n: "Pork giniling",
    c: "Filipino",
    p: "Pork",
    t: 30,
    i: [["Ground pork", 350, "g", 110, "M"], ["Potatoes", 200, "g", 24, "P"], ["Carrots", 1, "pc", 15, "P"], ["Tomato pasta sauce", 180, "g", 36, "K"], ["Garlic", 4, "cloves", 6, "P"], ["Onion", 1, "pc", 10, "P"], ["Soy sauce", 1.5, "tbsp", 5, "K"], ["Green peas (canned or frozen)", 60, "g", 24, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Sauté minced garlic and diced onion 2 min in 1 tbsp oil.", "Add ground pork and brown 5 min, breaking up clumps.", "Stir in soy sauce, tomato sauce, and 1/2 cup water; simmer 10 min.", "Add diced potatoes and carrots for 8 min, then peas for 2 min. Serve with steamed rice."],
  },
  {
    n: "Bangus sisig",
    c: "Filipino",
    p: "Seafood",
    t: 25,
    i: [["Bangus belly", 350, "g", 120, "S"], ["Onion", 2, "pcs", 20, "P"], ["Siling labuyo", 2, "pcs", 4, "P"], ["Calamansi", 5, "pcs", 10, "P"], ["Mayonnaise", 2, "tbsp", 10, "K"], ["Soy sauce", 1.5, "tbsp", 5, "K"], ["Butter", 20, "g", 12, "D"], ["Eggs", 1, "pc", 10, "D"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Pan-fry bangus belly until crisp, then flake into bite-size chunks.", "Melt butter in a hot skillet and sauté diced onion and chopped chilies 2 min.", "Toss in flaked bangus, soy sauce, calamansi juice, and mayonnaise.", "Top with a fried egg and serve hot with steamed rice."],
  },
  {
    n: "Chicken afritada",
    c: "Filipino",
    p: "Chicken",
    t: 40,
    i: [["Chicken thighs", 500, "g", 118, "M"], ["Tomato pasta sauce", 200, "g", 40, "K"], ["Potatoes", 250, "g", 30, "P"], ["Carrots", 1, "pc", 15, "P"], ["Bell pepper", 1, "pc", 35, "P"], ["Garlic", 4, "cloves", 6, "P"], ["Onion", 1, "pc", 10, "P"], ["Fish sauce", 1, "tbsp", 4, "K"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Brown chicken thighs in 1 tbsp oil 5 min, then set aside.", "Sauté onion and garlic 2 min. Return chicken and add tomato sauce, 1 cup water, and fish sauce.", "Simmer covered 20 min, then add potatoes and carrots for 8 min.", "Toss in bell pepper for 2 min until tender-crisp. Serve with rice."],
  },
  {
    n: "Beef gyudon rice bowl",
    c: "Japanese",
    p: "Beef",
    t: 20,
    i: [["Beef sirloin, thin sliced", 300, "g", 155, "M"], ["Onion", 1, "pc", 10, "P"], ["Soy sauce", 3, "tbsp", 9, "K"], ["Ginger", 1, "thumb", 8, "P"], ["Eggs", 2, "pcs", 20, "D"], ["Spring onion", 1, "bunch", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Simmer sliced onion in 3/4 cup water, soy sauce, 1 tbsp sugar, and grated ginger for 5 min.", "Add thinly sliced beef and cook gently 3–4 min until just cooked through.", "Serve beef and savory broth over bowls of hot steamed rice.", "Top with soft-cooked eggs and sliced spring onions."],
  },
  {
    n: "Chicken oyakodon",
    c: "Japanese",
    p: "Chicken",
    t: 25,
    i: [["Chicken thighs", 350, "g", 85, "M"], ["Eggs", 3, "pcs", 30, "D"], ["Onion", 1, "pc", 10, "P"], ["Soy sauce", 2.5, "tbsp", 8, "K"], ["Spring onion", 1, "bunch", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Simmer sliced onion in 2/3 cup water, soy sauce, and 1 tbsp sugar for 4 min.", "Add bite-size chicken thighs and simmer 6–7 min until cooked through.", "Pour lightly beaten eggs over chicken, cover 1–2 min until softly set.", "Slide over steamed rice and garnish with spring onions."],
  },
  {
    n: "Kimchi fried rice with egg",
    c: "Korean",
    p: "Pork",
    t: 20,
    i: [["Kimchi", 180, "g", 95, "B"], ["Bacon", 120, "g", 88, "M"], ["Rice (uncooked)", 220, "g", 17, "K"], ["Gochujang", 1, "tbsp", 18, "K"], ["Sesame oil", 1, "tsp", 8, "K"], ["Eggs", 2, "pcs", 20, "D"], ["Spring onion", 1, "bunch", 10, "P"]],
    s: ["Cook and cool rice (or use day-old rice). Chop kimchi and bacon.", "Crisp bacon in a skillet 3 min, then stir-fry chopped kimchi 3 min.", "Add rice and gochujang; stir-fry on high heat 4 min until lightly toasted.", "Drizzle sesame oil, top with fried eggs and spring onion."],
  },
  {
    n: "Pad Thai with shrimp",
    c: "Thai",
    p: "Seafood",
    t: 25,
    i: [["Bihon", 180, "g", 32, "K"], ["Shrimp", 250, "g", 135, "S"], ["Eggs", 2, "pcs", 20, "D"], ["Firm tofu", 120, "g", 16, "D"], ["Fish sauce", 2, "tbsp", 8, "K"], ["Roasted peanuts", 3, "tbsp", 12, "K"], ["Spring onion", 1, "bunch", 10, "P"], ["Calamansi", 4, "pcs", 8, "P"]],
    s: ["Soak rice noodles in warm water until pliable, then drain.", "Mix sauce: fish sauce, 1.5 tbsp sugar, 2 tbsp vinegar or tamarind, and 2 tbsp water.", "Sear cubed tofu and shrimp in a hot wok; push aside and scramble eggs.", "Toss in noodles and sauce 2–3 min until absorbed. Top with peanuts, spring onion, and calamansi."],
  },
  {
    n: "Thai green curry chicken",
    c: "Thai",
    p: "Chicken",
    t: 30,
    i: [["Chicken thighs", 450, "g", 108, "M"], ["Coconut milk", 250, "ml", 42, "K"], ["Bell pepper", 1, "pc", 35, "P"], ["Baguio beans", 150, "g", 22, "P"], ["Basil", 1, "bunch", 20, "P"], ["Curry powder", 1.5, "tbsp", 18, "K"], ["Fish sauce", 1.5, "tbsp", 6, "K"], ["Garlic", 3, "cloves", 5, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Sauté minced garlic and curry paste/powder in 2 tbsp thick coconut milk 2 min until fragrant.", "Add sliced chicken thighs and cook 4 min.", "Pour in remaining coconut milk, 1/2 cup water, and fish sauce; simmer 12 min.", "Add green beans and bell pepper for 4 min, finish with basil leaves, and serve with rice."],
  },
  {
    n: "Kung pao chicken",
    c: "Chinese",
    p: "Chicken",
    t: 25,
    i: [["Chicken thighs", 450, "g", 108, "M"], ["Bell pepper", 1, "pc", 35, "P"], ["Roasted peanuts", 4, "tbsp", 16, "K"], ["Soy sauce", 2.5, "tbsp", 8, "K"], ["Garlic", 4, "cloves", 6, "P"], ["Ginger", 1, "thumb", 8, "P"], ["Cornstarch", 1, "tbsp", 3, "K"], ["Spring onion", 1, "bunch", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Toss cubed chicken with 1 tbsp soy sauce and 1 tsp cornstarch.", "Whisk remaining soy sauce, 1 tbsp vinegar, 1 tbsp sugar, 1 tsp cornstarch, and 3 tbsp water.", "Stir-fry chicken over high heat 4–5 min until browned. Add garlic, ginger, and diced bell pepper for 2 min.", "Pour in sauce and peanuts, toss 1 min until glossy, and serve over rice."],
  },
  {
    n: "Mapo tofu",
    c: "Chinese",
    p: "Vegetable",
    t: 20,
    i: [["Firm tofu", 350, "g", 42, "D"], ["Button mushrooms", 150, "g", 60, "P"], ["Garlic", 4, "cloves", 6, "P"], ["Ginger", 1, "thumb", 8, "P"], ["Gochujang", 1, "tbsp", 18, "K"], ["Soy sauce", 2, "tbsp", 6, "K"], ["Cornstarch", 1, "tbsp", 3, "K"], ["Spring onion", 1, "bunch", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Cube tofu and finely chop mushrooms.", "Sauté garlic, ginger, and chopped mushrooms 4 min until golden.", "Stir in gochujang, soy sauce, and 3/4 cup water. Gently slide in tofu cubes and simmer 5 min.", "Thicken with 1 tbsp cornstarch mixed in 2 tbsp water. Top with spring onions and serve over rice."],
  },
  {
    n: "Creamy chicken Alfredo pasta",
    c: "Italian",
    p: "Chicken",
    t: 25,
    i: [["Spaghetti", 200, "g", 28, "K"], ["Chicken breast", 300, "g", 88, "M"], ["All-purpose cream", 150, "ml", 30, "D"], ["Butter", 30, "g", 18, "D"], ["Grated parmesan", 40, "g", 40, "D"], ["Garlic", 3, "cloves", 5, "P"], ["Parsley", 1, "bunch", 15, "P"]],
    s: ["Boil pasta in salted water until al dente, saving 1/2 cup pasta water.", "Sear seasoned sliced chicken breast in 1 tbsp oil 5–6 min until golden; set aside.", "Melt butter, sauté garlic 30 sec, pour in cream and parmesan, and simmer 2 min.", "Toss pasta and chicken in the sauce with splashes of pasta water. Garnish with parsley."],
  },
  {
    n: "Honey garlic glazed salmon",
    c: "Western",
    p: "Seafood",
    t: 20,
    i: [["Salmon fillet", 320, "g", 340, "S"], ["Honey", 2, "tbsp", 16, "K"], ["Soy sauce", 2, "tbsp", 6, "K"], ["Garlic", 4, "cloves", 6, "P"], ["Lemon", 1, "pc", 20, "P"], ["Broccoli", 200, "g", 56, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Pat salmon dry and season with salt and pepper. Mix honey, soy sauce, minced garlic, and lemon juice.", "Sear salmon skin-side down 4 min, flip and pour glaze into the pan.", "Baste salmon 3–4 min until cooked through and glaze is syrupy.", "Steam broccoli 3 min and serve alongside salmon and steamed rice."],
  },
  {
    n: "Chicken quesadillas",
    c: "Mexican",
    p: "Chicken",
    t: 20,
    i: [["Chicken breast", 300, "g", 88, "M"], ["Taco shells or tortillas", 4, "pcs", 52, "B"], ["Cheddar cheese", 100, "g", 50, "D"], ["Bell pepper", 1, "pc", 35, "P"], ["Onion", 1, "pc", 10, "P"], ["Taco seasoning", 1, "pack", 40, "K"]],
    s: ["Dice chicken, bell pepper, and onion. Sauté with taco seasoning 6 min until cooked.", "Lay a tortilla in a dry skillet, scatter cheese and half the chicken filling, and fold.", "Toast 2 min per side until crisp and cheese melts.", "Slice into wedges and serve warm."],
  },
  {
    n: "Butter chicken",
    c: "Indian",
    p: "Chicken",
    t: 35,
    i: [["Chicken thighs", 450, "g", 108, "M"], ["Tomato pasta sauce", 200, "g", 40, "K"], ["All-purpose cream", 100, "ml", 20, "D"], ["Butter", 30, "g", 18, "D"], ["Curry powder", 2, "tbsp", 24, "K"], ["Garlic", 4, "cloves", 6, "P"], ["Ginger", 1, "thumb", 8, "P"], ["Onion", 1, "pc", 10, "P"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Brown cubed chicken thighs in 1 tbsp butter 5 min; set aside.", "Sauté onion, garlic, ginger, and curry powder in remaining butter 3 min.", "Add tomato sauce and 1/2 cup water; simmer 10 min, then return chicken for 8 min.", "Swirl in cream, simmer 2 min, and serve hot with rice."],
  },
  {
    n: "Garlic tofu and broccoli bowl",
    c: "Chinese",
    p: "Vegetable",
    t: 25,
    i: [["Firm tofu", 300, "g", 36, "D"], ["Broccoli", 250, "g", 70, "P"], ["Carrots", 1, "pc", 15, "P"], ["Soy sauce", 2.5, "tbsp", 8, "K"], ["Oyster sauce", 1, "tbsp", 5, "K"], ["Garlic", 4, "cloves", 6, "P"], ["Cornstarch", 1.5, "tbsp", 4, "K"], ["Rice (uncooked)", 200, "g", 15, "K"]],
    s: ["Cube pressed tofu, toss with 1 tbsp cornstarch, and pan-fry 6–7 min until crisp.", "Blanch broccoli florets and sliced carrot 2 min, then drain.", "Sauté garlic 30 sec, pour in soy sauce, oyster sauce, 1/2 cup water, and 1/2 tbsp cornstarch.", "Toss tofu and vegetables in the glossy garlic sauce and serve over rice."],
  },
];

function parseMealDbToRecipe(meal, knownNames = []) {
  if (!meal || !meal.strMeal) return null;
  const rawLines = [];
  for (let k = 1; k <= 20; k++) {
    const ing = String(meal[`strIngredient${k}`] || "").trim();
    const msr = String(meal[`strMeasure${k}`] || "").trim();
    if (!ing) continue;
    rawLines.push(msr ? `${msr} ${ing}` : ing);
  }
  const scale = 0.5; // TheMealDB recipes are typically ~4 servings -> scale to 2 pax
  const parsed = rawLines.map((l) => parseIngredientLine(l, scale, knownNames)).filter(Boolean);
  if (parsed.length < 3) return null;
  const steps = String(meal.strInstructions || "")
    .replace(/\r/g, "\n")
    .split(/\n+/)
    .map((x) => x.replace(/^\s*(?:step\s*)?\d+[\).:\-\s]+/i, "").trim())
    .filter((x) => x.length >= 12)
    .slice(0, 8);
  const dishName = decodeHtmlEntities(meal.strMeal).trim();
  const protein = inferProtein(dishName, parsed);
  const cuisine = inferCuisine(meal.strArea || "", dishName, "");
  const src = meal.strSource && /^https?:\/\//i.test(meal.strSource)
    ? meal.strSource
    : `https://www.themealdb.com/meal/${meal.idMeal}`;
  return {
    n: dishName,
    c: cuisine,
    p: protein,
    t: 35,
    i: parsed,
    s: steps.length ? steps : ["Prepare all ingredients, cook protein until done, combine with sauce and vegetables, and serve warm."],
    img: validWebImg(meal.strMealThumb) ? meal.strMealThumb : "",
    src,
    srcName: "TheMealDB",
  };
}

async function fetchMealDbDiscover(cuisine, protein, existingSet, needed, knownNames = []) {
  const results = [];
  const ids = [];
  try {
    const area = MEALDB_AREA_BY_CUISINE[String(cuisine || "").toLowerCase()];
    const cat = MEALDB_CATEGORY_BY_PROTEIN[String(protein || "").toLowerCase()];
    const urls = [];
    if (area) urls.push(`https://www.themealdb.com/api/json/v1/1/filter.php?a=${encodeURIComponent(area)}`);
    if (cat) urls.push(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(cat)}`);
    if (!urls.length) {
      const areas = ["Filipino", "Japanese", "Thai", "Italian", "Chinese", "Mexican", "Indian", "Vietnamese", "Greek", "Spanish", "French", "American", "Malaysian", "British"];
      const cats = ["Chicken", "Beef", "Pork", "Seafood", "Vegetarian", "Pasta"];
      const pickAreas = areas.sort(() => Math.random() - 0.5).slice(0, 2);
      const pickCats = cats.sort(() => Math.random() - 0.5).slice(0, 2);
      pickAreas.forEach((a) => urls.push(`https://www.themealdb.com/api/json/v1/1/filter.php?a=${encodeURIComponent(a)}`));
      pickCats.forEach((c) => urls.push(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(c)}`));
    }
    const lists = await Promise.allSettled(
      urls.map((u) => fetch(u, { headers: WIKI_HEADERS, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)))
    );
    const pool = [];
    lists.forEach((r) => {
      if (r.status === "fulfilled" && Array.isArray(r.value?.meals)) {
        pool.push(...r.value.meals);
      }
    });
    const shuffled = pool
      .filter((m) => m && m.idMeal && m.strMeal && !existingSet.has(decodeHtmlEntities(m.strMeal).toLowerCase().trim()))
      .sort(() => Math.random() - 0.5);
    const seenIds = new Set();
    for (const m of shuffled) {
      if (ids.length >= needed + 8) break;
      if (!seenIds.has(m.idMeal)) {
        seenIds.add(m.idMeal);
        ids.push(m.idMeal);
      }
    }
    const details = await Promise.allSettled(
      ids.map((id) =>
        fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(id)}`, {
          headers: WIKI_HEADERS,
          signal: AbortSignal.timeout(5000),
        }).then((r) => (r.ok ? r.json() : null))
      )
    );
const PH_ALT_OK_RE = /\b(rice|short-grain rice|spinach|kangkong|fish sauce|sour(ed)? cream|cream cheese|mozzarella|parmesan|cheddar|feta|tamarind|coriander|cilantro|lemon|lime|brown sugar|wheat flour|rum|chicken|beef|pork|taro|potato|chayote|sayote|tilapia|squid|tuna|mackerel|yoghurt|yogurt|butter|oil|margarine|spring onion|mustard greens|cabbage|foil|water|milk|apple juice|sugar|vinegar|shrimp|prawn|bread|soy sauce|stock|broth|paprika|salt|onion|garlic|tomato|carrot|ginger|egg|flour|cream|banana|coconut|peanut|cashew|almond|tofu|jalapeno|filo|watercress|macadamia)\b/i;
const PH_UNAVAIL_ING_RE = [
  /\b(reindeer|horsemeat|kazy|rabbit|veal|mutton|poussin|tail fat|suet|black pudding|haggis|venison|pheasant|kidneys?|aged salo|salo)\b/,
  /\b(stockfish|salt cod|hilsa|herring|nile perch|pike-perch|trout|whitefish|roe or milt|small bony rockfish|small cold-water prawns|whitebait|carp|crayfish|maldive fish|cockles?|conch)\b/,
  /\b(rookworst|kielbasa|merguez|morcilla|njegusi|white sausage|sausage casings?|smoked pork collar)\b/,
  /\b(qurut|jameed|gjize|brynza|suluguni|kajmak|vacherin|kashkaval|cuajada|ayib|akkawi|datshi|bergkase|kefalotyri|oaxaca cheese|catupiry|paraguayan cheese|cheese curds?|skyr|katyk|matsoni|matsun|suzma|kefir|bulgarian white cheese|brined (white )?cheese|white brined cheese|salty white cheese|young salted cheese|frying cheese|curd cheese|rennet)\b/,
  /\b(ackee|eru leaf|waterleaf|ugwu|bitterleaf|molokhia|bredes mafana|gundruk|fermented tea leaves|fermented locust beans?|egusi|palm fruit pulp|red palm oil|dende|gari|attieke|pounded cassava leaves|cassava dough|dried sorghum|sorghum)\b/,
  /\b(teff|injera|ersho|freekeh|dzavar|kama flour|bran bors|devzira|spelt flour|rye malt|rye sourdough|rye starter|rye flour|dark rye bread|rye bread)\b/,
  /\b(african aubergines?|matoke|yautia|name yam|hokkaido pumpkins?|dried porcini|celeriac|swede|parsnips?|rutabaga|turnips?|sorrel|lovage|summer savory|savory|water lily stems?)\b/,
  /\b(haskap|lingonberr|bilberr|barberr|sour cherr|dried sour plums?|ripe yellow plums?|blackcurrant|dried pears?)\b/,
  /\b(tomatillos?|poblanos?|ancho chill|guajillo|mulato chill|pasilla|cobanero|aji|locoto|hot cherry pepper|masa harina|masarepa|arepas?|tamalitos?|hominy|dried guascas|precooked corn flour)\b/,
  /\b(fabes beans?|dried fava beans?|lupini|grey peas?|ful medames|ground dried okra|soured cabbage|soured turnip|cucumber brine|sauerkraut)\b/,
  /\b(prahok|padaek|shito sauce|salsa lizano|niter kibbeh|berbere|mitmita|ras el hanout|baharat|khmeli suneli|hawaij|bizar spice|char masala|durban curry|biber salcasi|aleppo pepper|zhug|harissa|amba|mahlab|loomi|dried limes?|lemon myrtle|timur pepper|marigold petals?|nigella|sumac|pomegranate molasses|dried pomegranate|preserved lemons?|seven-spice|goraka|horseradish|juniper berries?|rose\s?water|orange blossom water)\b/,
  /\b(kataifi|somun|taboon|fatir|corek|lavash|warqa|malsouka|aquavit|rakija|kirsch|anise liqueur|dark belgian beer|tej|vine leaves|smoking wood chips|hickory or apple wood)\b/,
];

function isPhAvailableRecipe(rec) {
  if (!rec || !Array.isArray(rec.i)) return false;
  for (const row of rec.i) {
    const s = String(row?.[0] || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    if (!s) continue;
    if (/\bor\b/.test(s)) {
      const parts = s.split(/\bor\b/).map((x) => x.trim()).filter(Boolean);
      if (parts.some((x) => !PH_UNAVAIL_ING_RE.some((re) => re.test(x)) && PH_ALT_OK_RE.test(x))) continue;
    }
    if (PH_UNAVAIL_ING_RE.some((re) => re.test(s))) return false;
  }
  return true;
}

    for (const d of details) {
      if (results.length >= needed) break;
      const meal = d.status === "fulfilled" ? d.value?.meals?.[0] : null;
      const rec = parseMealDbToRecipe(meal, knownNames);
      if (!rec || !isPhAvailableRecipe(rec)) continue;
      const key = rec.n.toLowerCase().trim();
      if (existingSet.has(key)) continue;
      if (protein && rec.p.toLowerCase() !== protein.toLowerCase()) continue;
      existingSet.add(key);
      results.push(rec);
    }
    // If still short and no specific filter was set, top up with live random meals
    if (results.length < needed && !cuisine && !protein) {
      const tries = Math.min(8, (needed - results.length) + 3);
      const randCalls = await Promise.allSettled(
        Array.from({ length: tries }, () =>
          fetch("https://www.themealdb.com/api/json/v1/1/random.php", {
            headers: WIKI_HEADERS,
            signal: AbortSignal.timeout(5000),
          }).then((r) => (r.ok ? r.json() : null))
        )
      );
      for (const d of randCalls) {
        if (results.length >= needed) break;
        const meal = d.status === "fulfilled" ? d.value?.meals?.[0] : null;
        const rec = parseMealDbToRecipe(meal, knownNames);
        if (!rec || !isPhAvailableRecipe(rec)) continue;
        const key = rec.n.toLowerCase().trim();
        if (existingSet.has(key)) continue;
        existingSet.add(key);
        results.push(rec);
      }
    }
  } catch {
    // Fallback gracefully to curated recipes
  }
  return results;
}

let COMMUNITY_POOL = [];
try {
  const commPath = path.join(__dirname, "public", "community-recipes.json");
  if (fs.existsSync(commPath)) {
    const parsed = JSON.parse(fs.readFileSync(commPath, "utf8"));
    if (Array.isArray(parsed)) COMMUNITY_POOL = parsed;
  }
} catch {
  COMMUNITY_POOL = [];
}

app.post("/api/recipes/discover", requireFamilyAuth, async (req, res) => {
  try {
    const existingNames = Array.isArray(req.body?.existingNames) ? req.body.existingNames : [];
    const rawCuisine = String(req.body?.cuisine || "").trim();
    const rawProtein = String(req.body?.protein || "").trim();
    const cuisine = /^(any|all)$/i.test(rawCuisine) ? "" : rawCuisine;
    const protein = /^(any|all)$/i.test(rawProtein) ? "" : rawProtein;
    const count = Math.max(1, Math.min(20, Number(req.body?.count) || 5));
    const knownNames = Array.isArray(req.body?.knownNames) ? req.body.knownNames.slice(0, 300) : [];

    const existingSet = new Set(existingNames.map((n) => decodeHtmlEntities(String(n || "")).toLowerCase().trim()).filter(Boolean));
    const out = [];

    // Pull live open-license recipes from API
    const live = await fetchMealDbDiscover(cuisine, protein, existingSet, count, knownNames);
    out.push(...live);

    // Fill any remaining slots from community open-license repos (UniTools + JSON Cookbook) and curated pool
    if (out.length < count) {
      const combinedPool = [...COMMUNITY_POOL, ...DISCOVER_RECIPES].filter((r) => {
        if (!r || !r.n || existingSet.has(r.n.toLowerCase().trim())) return false;
        if (cuisine && String(r.c || "").toLowerCase() !== cuisine.toLowerCase()) return false;
        if (protein && String(r.p || "").toLowerCase() !== protein.toLowerCase()) return false;
        return true;
      }).sort(() => Math.random() - 0.5);

      for (const r of combinedPool) {
        if (out.length >= count) break;
        const k = r.n.toLowerCase().trim();
        if (!existingSet.has(k)) {
          existingSet.add(k);
          out.push({ ...r });
        }
      }
    }

    // Resolve real food photo URLs for any discovered recipe missing an img
    await Promise.all(
      out.map(async (r) => {
        if (r.img && validWebImg(r.img)) return;
        const cands = await resolveDishPhotoCandidates(r.n, r.c, r.p).catch(() => []);
        if (cands[0]?.url) r.img = cands[0].url;
      })
    );

    return res.json({ ok: true, recipes: out });
  } catch {
    return res.status(502).json({ error: "Could not discover recipes right now. Please try again." });
  }
});

const ITEM_ALIASES = {
  "baguio beans": "green beans",
  "siling labuyo": "bird's eye chili",
  "siling haba": "chili pepper",
  "kangkong": "water spinach",
  "pechay": "bok choy",
  "sayote": "chayote",
  "kalabasa": "kabocha squash",
  "malunggay": "moringa",
  "calamansi": "calamondin",
  "sinigang mix": "tamarind",
  "bihon": "rice vermicelli",
  "tonkatsu sauce": "tonkatsu",
  "all-purpose cream": "heavy cream",
  "sliced bread": "sliced bread",
  "rice": "white rice",
};

const MEALDB_ITEM_MAP = {
  "beef sirloin": ["Beef"],
  "beef": ["Beef"],
  "ground beef": ["Minced Beef", "Beef"],
  "beef tapa": ["Beef"],
  "pork chops": ["Pork Chops", "Pork"],
  "pork ribs": ["Pork"],
  "pork loin": ["Pork"],
  "pork belly": ["Pork Belly", "Pork"],
  "pork": ["Pork"],
  "ground pork": ["Pork"],
  "chicken thighs": ["Chicken Thighs", "Chicken"],
  "chicken breast": ["Chicken Breast", "Chicken"],
  "chicken": ["Chicken"],
  "chicken broth cube": ["Chicken Stock Cube", "Chicken Stock"],
  "salmon fillet": ["Salmon"],
  "white fish fillet": ["White Fish", "Cod", "Tilapia"],
  "shrimp": ["King Prawns", "Prawns"],
  "cooked shrimp": ["King Prawns", "Prawns"],
  "squid": ["Squid"],
  "eggs": ["Egg"],
  "egg": ["Egg"],
  "garlic": ["Garlic"],
  "onion": ["Onion"],
  "red onion": ["Red Onion", "Onion"],
  "spring onion": ["Spring Onions"],
  "shallots": ["Shallots"],
  "tomatoes": ["Tomatoes", "Tomato"],
  "cherry tomatoes": ["Cherry Tomatoes", "Tomatoes"],
  "potatoes": ["Potatoes"],
  "sweet potato": ["Sweet Potatoes"],
  "carrots": ["Carrots"],
  "broccoli": ["Broccoli"],
  "cauliflower": ["Cauliflower"],
  "cabbage": ["Cabbage"],
  "lettuce": ["Lettuce"],
  "salad greens": ["Lettuce"],
  "spinach": ["Spinach"],
  "asparagus": ["Asparagus"],
  "cucumber": ["Cucumber"],
  "radish": ["Radish"],
  "bell pepper": ["Red Pepper", "Bell Pepper"],
  "green beans": ["Green Beans"],
  "baguio beans": ["Green Beans"],
  "green peas": ["Peas"],
  "bok choy": ["Pak Choi"],
  "pechay": ["Pak Choi"],
  "button mushrooms": ["Mushrooms"],
  "oyster mushrooms": ["Mushrooms"],
  "shiitake mushrooms": ["Shiitake Mushrooms", "Mushrooms"],
  "avocado": ["Avocado"],
  "lemon": ["Lemon"],
  "lime": ["Lime"],
  "calamansi": ["Lime"],
  "lemongrass": ["Lemongrass"],
  "ginger": ["Ginger"],
  "basil": ["Basil"],
  "parsley": ["Parsley"],
  "corn on the cob": ["Sweetcorn"],
  "chili pepper": ["Red Chilli"],
  "chili flakes": ["Chilli Powder"],
  "siling labuyo": ["Red Chilli"],
  "siling haba": ["Green Chilli"],
  "soy sauce": ["Soy Sauce"],
  "oyster sauce": ["Oyster Sauce"],
  "fish sauce": ["Fish Sauce"],
  "sesame oil": ["Sesame Oil"],
  "olive oil": ["Olive Oil"],
  "peanut butter": ["Peanut Butter"],
  "honey": ["Honey"],
  "ketchup": ["Tomato Ketchup"],
  "mayonnaise": ["Mayonnaise"],
  "butter": ["Butter"],
  "milk": ["Milk"],
  "heavy cream": ["Heavy Cream", "Double Cream"],
  "all-purpose cream": ["Heavy Cream", "Double Cream"],
  "evaporated milk": ["Evaporated Milk"],
  "plain yogurt": ["Yogurt"],
  "cheddar cheese": ["Cheddar Cheese"],
  "mozzarella": ["Mozzarella"],
  "grated parmesan": ["Parmesan"],
  "coconut milk": ["Coconut Milk"],
  "coconut cream": ["Coconut Cream"],
  "cornstarch": ["Cornstarch"],
  "flour": ["Plain Flour"],
  "brown sugar": ["Brown Sugar"],
  "curry powder": ["Curry Powder"],
  "tamarind": ["Tamarind Paste"],
  "sinigang mix": ["Tamarind Paste"],
  "spaghetti": ["Spaghetti"],
  "penne": ["Penne Rigate"],
  "egg noodles": ["Egg Noodles"],
  "rice vermicelli": ["Rice Noodles"],
  "white rice": ["Rice"],
  "rice": ["Rice"],
  "firm tofu": ["Tofu"],
  "tofu": ["Tofu"],
  "pita bread": ["Pita Bread"],
  "tortilla": ["Tortillas"],
  "tortillas": ["Tortillas"],
  "sliced bread": ["Bread"],
  "baguette": ["Bread"],
  "breadcrumbs": ["Breadcrumbs"],
  "panko breadcrumbs": ["Panko Breadcrumbs", "Breadcrumbs"],
  "bacon": ["Bacon"],
  "ham": ["Ham"],
  "chickpeas": ["Chickpeas"],
  "pineapple": ["Pineapple"],
  "pineapple tidbits": ["Pineapple"],
  "mango": ["Mango"],
  "ripe mango": ["Mango"],
  "basil pesto": ["Pesto"],
  "basil pesto jar": ["Pesto"],
  "hoisin sauce": ["Hoisin Sauce"],
  "zucchini": ["Zucchini"],
  "chives": ["Chives"],
  "turmeric": ["Turmeric"],
};

function toTitleWords(s) {
  return String(s || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function cleanItemBase(name) {
  return String(name || "")
    .toLowerCase()
    .split(",")[0]
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(uncooked|thin sliced|thin-sliced|canned|frozen|grated|plain|firm|dried|mixed|cooking|all-purpose|small pack|jar|fresh|ripe|boiled|regular|quick|chopped|sliced|diced|minced|peeled)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanItemQuery(name) {
  const base = cleanItemBase(name);
  return ITEM_ALIASES[base] || base || String(name || "").trim();
}

async function checkMealDbIngredientUrl(candidate) {
  const url = `https://www.themealdb.com/images/ingredients/${encodeURIComponent(candidate)}-Small.png`;
  try {
    const r = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(2500) });
    const ct = r.headers.get("content-type") || "";
    if (r.ok && /^image\//i.test(ct)) return url;
  } catch {}
  return "";
}

async function searchTheMealDbIngredientPhoto(name) {
  const rawLow = String(name || "").toLowerCase().split(",")[0].replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
  const base = cleanItemBase(name);
  const aliased = ITEM_ALIASES[base] || "";
  const candidates = [];
  const push = (v) => { if (v && !candidates.includes(v)) candidates.push(v); };

  if (MEALDB_ITEM_MAP[rawLow]) MEALDB_ITEM_MAP[rawLow].forEach(push);
  if (MEALDB_ITEM_MAP[base]) MEALDB_ITEM_MAP[base].forEach(push);
  if (aliased && MEALDB_ITEM_MAP[aliased]) MEALDB_ITEM_MAP[aliased].forEach(push);

  if (base) {
    push(toTitleWords(base));
    if (base.endsWith("s") && base.length > 3) push(toTitleWords(base.slice(0, -1)));
  }
  if (aliased) push(toTitleWords(aliased));

  for (const cand of candidates.slice(0, 4)) {
    const okUrl = await checkMealDbIngredientUrl(cand);
    if (okUrl) return okUrl;
  }
  return "";
}

async function resolveItemPhoto(name) {
  const q = cleanItemQuery(name);
  const ck = "item2:" + q;
  const hit = photoCache.get(ck);
  if (hit !== undefined && hit.url) return hit.url;
  if (hit !== undefined && !hit.url && Date.now() - (hit.at || 0) < 60 * 60 * 1000) return "";
  try {
    // 1. Prefer verified real studio ingredient photos from TheMealDB
    let url = await searchTheMealDbIngredientPhoto(name);
    // 2. Strict photograph-only fallback (JPEG/WebP only — blocks PNG drawings/illustrations/botanical plates)
    if (!url) {
      const photoOnly = (list) => list.filter((x) => /\.(jpe?g|webp)(\?|$)/i.test(x.url) && !BAD_IMG_RE.test(x.title || "") && !BAD_IMG_RE.test(x.url || ""));
      let list = photoOnly(await searchWikipediaImages(q, 240));
      if (!list.length) list = photoOnly(await searchCommonsImages(`${q} food ingredient photo`, 240));
      if (!list.length) list = photoOnly(await searchCommonsImages(`${q} vegetable OR fruit OR spice OR sauce`, 240));
      url = list[0]?.url || "";
    }
    photoCache.set(ck, { url, at: Date.now() });
    return url;
  } catch {
    return "";
  }
}

app.post("/api/item-photos", requireFamilyAuth, async (req, res) => {
  try {
    const raw = Array.isArray(req.body?.items) ? req.body.items : [];
    const items = [...new Set(raw.map((x) => String(x || "").trim()).filter(Boolean))].slice(0, 30);
    const urls = {};
    for (let i = 0; i < items.length; i += 6) {
      const batch = items.slice(i, i + 6);
      const got = await Promise.all(batch.map((name) => resolveItemPhoto(name)));
      batch.forEach((name, idx) => {
        urls[name] = got[idx] || "";
      });
    }
    return res.json({ urls });
  } catch (err) {
    return res.status(502).json({ error: "Could not fetch item photos." });
  }
});

app.post("/api/account/delete", requireFamilyAuth, async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    const email = String(req.user?.email || "").trim().toLowerCase();
    const wipeHousehold = req.body?.scope === "household";
    const hdr = { apikey: SB_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal" };

    if (wipeHousehold) {
      await Promise.allSettled([
        fetch(`${SB_URL}/rest/v1/pantry?name=neq.__never__`, { method: "DELETE", headers: hdr }),
        fetch(`${SB_URL}/rest/v1/recipes?name=neq.__never__`, { method: "DELETE", headers: hdr }),
        fetch(`${SB_URL}/rest/v1/photos?slug=neq.__never__`, { method: "DELETE", headers: hdr }),
        fetch(`${SB_URL}/rest/v1/app_state?key=eq.main`, { method: "DELETE", headers: hdr }),
        fetch(`${SB_URL}/rest/v1/app_state?key=eq.voice_state`, { method: "DELETE", headers: hdr }),
      ]);
      voiceStore.voiceKey = "";
      voiceStore.voiceKeySalt = "";
      voiceStore.voiceKeyHash = "";
      voiceStore.voiceKeyHint = "";
      voiceStore.snapshot = null;
      voiceStore.pending = [];
      voiceStore.cookSession = { dishName: "", steps: [], stepIndex: 0, updatedAt: 0 };
      try { if (fs.existsSync(VOICE_STORE_PATH)) fs.unlinkSync(VOICE_STORE_PATH); } catch {}
    } else if (email && !ALLOWED_EMAILS.includes(email)) {
      const r = await fetch(`${SB_URL}/rest/v1/app_state?key=eq.main&select=value`, { headers: hdr });
      const rows = r.ok ? await r.json().catch(() => []) : [];
      const val = rows?.[0]?.value;
      if (val && Array.isArray(val.familyEmails)) {
        val.familyEmails = val.familyEmails.filter((e) => String(e || "").trim().toLowerCase() !== email);
        await fetch(`${SB_URL}/rest/v1/app_state?on_conflict=key`, {
          method: "POST",
          headers: { ...hdr, Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify([{ key: "main", value: val, updated_at: new Date().toISOString() }]),
        });
      }
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    authCache.delete(tokenHash);
    familyCache = { emails: [], at: 0 };
    return res.json({ deleted: true, scope: wipeHousehold ? "household" : "account" });
  } catch (err) {
    return res.status(502).json({ error: "Could not complete account deletion request." });
  }
});

const VOICE_STORE_PATH = path.resolve(__dirname, ".mealy-voice-store.json");
const VOICE_STATE_ROW_KEY = "voice_state";
const voiceRateMap = new Map();
let voiceCloudLoadedAt = 0;
let voiceCloudLoadPromise = null;

function hashVoiceKey(key, saltHex) {
  return crypto.scryptSync(String(key || ""), String(saltHex || ""), 32).toString("hex");
}

function makeVoiceKeyHint(key) {
  const s = String(key || "");
  if (s.length < 10) return "••••••••";
  return `${s.slice(0, 4)}••••••••••••${s.slice(-4)}`;
}

function loadVoiceStore() {
  const def = {
    voiceKey: "",
    voiceKeySalt: "",
    voiceKeyHash: "",
    voiceKeyHint: "",
    snapshot: null,
    pending: [],
    cookSession: { dishName: "", steps: [], stepIndex: 0, updatedAt: 0 },
  };
  try {
    if (fs.existsSync(VOICE_STORE_PATH)) {
      const raw = fs.readFileSync(VOICE_STORE_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return {
          voiceKey: typeof parsed.voiceKey === "string" ? parsed.voiceKey : "",
          voiceKeySalt: typeof parsed.voiceKeySalt === "string" ? parsed.voiceKeySalt : "",
          voiceKeyHash: typeof parsed.voiceKeyHash === "string" ? parsed.voiceKeyHash : "",
          voiceKeyHint: typeof parsed.voiceKeyHint === "string" ? parsed.voiceKeyHint : "",
          snapshot: parsed.snapshot && typeof parsed.snapshot === "object" ? parsed.snapshot : null,
          pending: Array.isArray(parsed.pending) ? parsed.pending.slice(-50) : [],
          cookSession:
            parsed.cookSession && typeof parsed.cookSession === "object"
              ? {
                  dishName: String(parsed.cookSession.dishName || ""),
                  steps: Array.isArray(parsed.cookSession.steps) ? parsed.cookSession.steps.slice(0, 40) : [],
                  stepIndex: Number.isInteger(parsed.cookSession.stepIndex) ? parsed.cookSession.stepIndex : 0,
                  updatedAt: Number(parsed.cookSession.updatedAt) || 0,
                }
              : def.cookSession,
        };
      }
    }
  } catch {}
  return def;
}

const voiceStore = loadVoiceStore();

function extractBearerToken(req) {
  const m = String(req?.headers?.authorization || "").match(/^Bearer\s+(.+)$/i);
  return m && m[1] ? m[1].trim() : "";
}

function voiceKeyMatchesHash(candidate, saltHex, hashHex) {
  if (!candidate || !saltHex || !hashHex || !/^[0-9a-f]{64}$/i.test(hashHex)) return false;
  try {
    const derived = crypto.scryptSync(String(candidate), String(saltHex), 32);
    const expected = Buffer.from(hashHex, "hex");
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function buildCloudVoicePayload() {
  // Never write plaintext voiceKey to Supabase; persist only salted scrypt hash + masked hint.
  return {
    voiceKeySalt: voiceStore.voiceKeySalt || "",
    voiceKeyHash: voiceStore.voiceKeyHash || "",
    voiceKeyHint: voiceStore.voiceKeyHint || "",
    snapshot: voiceStore.snapshot || null,
    pending: Array.isArray(voiceStore.pending) ? voiceStore.pending.slice(-50) : [],
    cookSession: voiceStore.cookSession || { dishName: "", steps: [], stepIndex: 0, updatedAt: 0 },
    updatedAt: new Date().toISOString(),
  };
}

function applyCloudVoiceRow(val) {
  if (!val || typeof val !== "object") return;
  if (typeof val.voiceKeySalt === "string" && typeof val.voiceKeyHash === "string" && val.voiceKeySalt && val.voiceKeyHash) {
    voiceStore.voiceKeySalt = val.voiceKeySalt;
    voiceStore.voiceKeyHash = val.voiceKeyHash;
    voiceStore.voiceKeyHint = typeof val.voiceKeyHint === "string" ? val.voiceKeyHint : "";
    // Clear local plaintext cache if it does not match the authoritative cloud hash
    if (voiceStore.voiceKey && !voiceKeyMatchesHash(voiceStore.voiceKey, voiceStore.voiceKeySalt, voiceStore.voiceKeyHash)) {
      voiceStore.voiceKey = "";
    }
  }
  if (val.snapshot && typeof val.snapshot === "object") {
    const cloudAt = Date.parse(val.snapshot.syncedAt || "") || 0;
    const localAt = Date.parse(voiceStore.snapshot?.syncedAt || "") || 0;
    if (!voiceStore.snapshot || cloudAt >= localAt) {
      voiceStore.snapshot = val.snapshot;
    }
  }
  if (Array.isArray(val.pending)) {
    voiceStore.pending = val.pending.slice(-50);
  }
  if (val.cookSession && typeof val.cookSession === "object") {
    const cloudCk = Number(val.cookSession.updatedAt) || 0;
    const localCk = Number(voiceStore.cookSession?.updatedAt) || 0;
    if (cloudCk >= localCk) {
      voiceStore.cookSession = {
        dishName: String(val.cookSession.dishName || ""),
        steps: Array.isArray(val.cookSession.steps) ? val.cookSession.steps.slice(0, 40) : [],
        stepIndex: Number.isInteger(val.cookSession.stepIndex) ? val.cookSession.stepIndex : 0,
        updatedAt: cloudCk,
      };
    }
  }
}

async function persistVoiceStoreToSupabase(bearerToken = "") {
  const tokens = [];
  const srv = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (srv) tokens.push(srv);
  if (bearerToken) tokens.push(bearerToken);
  tokens.push(SB_KEY);
  const body = JSON.stringify([
    {
      key: VOICE_STATE_ROW_KEY,
      value: buildCloudVoicePayload(),
      updated_at: new Date().toISOString(),
    },
  ]);
  for (const tok of [...new Set(tokens)]) {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/app_state?on_conflict=key`, {
        method: "POST",
        headers: {
          apikey: SB_KEY,
          Authorization: `Bearer ${tok}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body,
      });
      if (r.ok) {
        voiceCloudLoadedAt = Date.now();
        return true;
      }
    } catch {}
  }
  return false;
}

async function loadVoiceStoreFromSupabase(bearerToken = "", force = false) {
  if (!force && voiceCloudLoadedAt > 0 && Date.now() - voiceCloudLoadedAt < 15_000) {
    return true;
  }
  if (voiceCloudLoadPromise && !force) return voiceCloudLoadPromise;

  const run = (async () => {
    const tokens = [];
    const srv = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    if (srv) tokens.push(srv);
    if (bearerToken) tokens.push(bearerToken);
    tokens.push(SB_KEY);

    for (const tok of [...new Set(tokens)]) {
      try {
        const r = await fetch(
          `${SB_URL}/rest/v1/app_state?key=eq.${encodeURIComponent(VOICE_STATE_ROW_KEY)}&select=value`,
          {
            headers: {
              apikey: SB_KEY,
              Authorization: `Bearer ${tok}`,
            },
          }
        );
        if (!r.ok) continue;
        const rows = await r.json().catch(() => []);
        if (Array.isArray(rows) && rows[0]?.value && typeof rows[0].value === "object") {
          applyCloudVoiceRow(rows[0].value);
          voiceCloudLoadedAt = Date.now();
          persistVoiceStoreLocal();
          return true;
        }
        // Row does not exist yet in Supabase; if we have local legacy key/snapshot, migrate up once
        if (Array.isArray(rows) && rows.length === 0) {
          voiceCloudLoadedAt = Date.now();
          if (voiceStore.voiceKey && (!voiceStore.voiceKeyHash || !voiceStore.voiceKeySalt)) {
            voiceStore.voiceKeySalt = crypto.randomBytes(16).toString("hex");
            voiceStore.voiceKeyHash = hashVoiceKey(voiceStore.voiceKey, voiceStore.voiceKeySalt);
            voiceStore.voiceKeyHint = makeVoiceKeyHint(voiceStore.voiceKey);
            persistVoiceStoreLocal();
            await persistVoiceStoreToSupabase(bearerToken);
          } else if (voiceStore.snapshot) {
            await persistVoiceStoreToSupabase(bearerToken);
          }
          return true;
        }
      } catch {}
    }
    return false;
  })();

  voiceCloudLoadPromise = run;
  try {
    return await run;
  } finally {
    if (voiceCloudLoadPromise === run) voiceCloudLoadPromise = null;
  }
}

function persistVoiceStoreLocal() {
  try {
    const tmp = VOICE_STORE_PATH + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(voiceStore), { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmp, VOICE_STORE_PATH);
  } catch {}
}

function persistVoiceStore(bearerToken = "") {
  persistVoiceStoreLocal();
  return persistVoiceStoreToSupabase(bearerToken).catch(() => false);
}

function setNewVoiceKey(rawKey) {
  const salt = crypto.randomBytes(16).toString("hex");
  voiceStore.voiceKey = rawKey;
  voiceStore.voiceKeySalt = salt;
  voiceStore.voiceKeyHash = hashVoiceKey(rawKey, salt);
  voiceStore.voiceKeyHint = makeVoiceKeyHint(rawKey);
}

async function getOrCreateVoiceKey(bearerToken = "") {
  const envKey = String(process.env.MEALY_VOICE_KEY || "").trim();
  if (envKey.length >= 16) {
    return {
      voiceKey: envKey,
      keyConfigured: true,
      keyHint: makeVoiceKeyHint(envKey),
      pinnedEnv: true,
      persisted: true,
    };
  }

  await loadVoiceStoreFromSupabase(bearerToken, false);

  // If a hashed key already exists in cloud, NEVER overwrite/reset it automatically
  if (voiceStore.voiceKeyHash && voiceStore.voiceKeySalt) {
    const hasPlain =
      voiceStore.voiceKey.length >= 16 &&
      voiceKeyMatchesHash(voiceStore.voiceKey, voiceStore.voiceKeySalt, voiceStore.voiceKeyHash);
    return {
      voiceKey: hasPlain ? voiceStore.voiceKey : "",
      keyConfigured: true,
      keyHint: voiceStore.voiceKeyHint || "••••••••",
      pinnedEnv: false,
      persisted: true,
    };
  }

  // First-time key creation
  const fresh =
    voiceStore.voiceKey && voiceStore.voiceKey.length >= 16
      ? voiceStore.voiceKey
      : crypto.randomBytes(24).toString("base64url");
  setNewVoiceKey(fresh);
  const saved = await persistVoiceStore(bearerToken);
  return {
    voiceKey: fresh,
    keyConfigured: true,
    keyHint: voiceStore.voiceKeyHint,
    pinnedEnv: false,
    persisted: !!saved,
  };
}

function timingSafeKeyEqual(candidate, expected) {
  if (!candidate || !expected) return false;
  const h1 = crypto.createHash("sha256").update(String(candidate)).digest();
  const h2 = crypto.createHash("sha256").update(String(expected)).digest();
  return crypto.timingSafeEqual(h1, h2);
}

function checkVoiceRateLimit(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || "unknown");
  const now = Date.now();
  let entry = voiceRateMap.get(ip);
  if (!entry || now - entry.start > 60_000) {
    entry = { start: now, count: 0 };
    voiceRateMap.set(ip, entry);
  }
  entry.count += 1;
  if (voiceRateMap.size > 500) {
    for (const [k, v] of voiceRateMap.entries()) {
      if (now - v.start > 60_000) voiceRateMap.delete(k);
    }
  }
  return entry.count <= 90;
}

function extractVoiceKey(req) {
  const hKey = String(req.headers["x-voice-key"] || "").trim();
  if (hKey) return hKey;
  const auth = String(req.headers.authorization || "").trim();
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (m && m[1]) return m[1].trim();
  const qKey = typeof req.query?.key === "string" ? req.query.key.trim() : "";
  if (qKey) return qKey;
  const bKey = typeof req.body?.key === "string" ? req.body.key.trim() : "";
  return bKey;
}

async function requireVoiceKey(req, res, next) {
  if (!checkVoiceRateLimit(req)) {
    return res.status(429).json({ ok: false, error: "Too many voice requests. Please try again in a minute." });
  }
  const candidate = extractVoiceKey(req);
  if (!candidate) {
    return res.status(401).json({ ok: false, error: "Invalid or missing Voice Key." });
  }

  const envKey = String(process.env.MEALY_VOICE_KEY || "").trim();
  if (envKey.length >= 16) {
    if (!timingSafeKeyEqual(candidate, envKey)) {
      return res.status(401).json({ ok: false, error: "Invalid or missing Voice Key." });
    }
    await loadVoiceStoreFromSupabase("", false);
    return next();
  }

  await loadVoiceStoreFromSupabase("", false);
  let valid = false;
  if (voiceStore.voiceKeyHash && voiceStore.voiceKeySalt) {
    valid = voiceKeyMatchesHash(candidate, voiceStore.voiceKeySalt, voiceStore.voiceKeyHash);
  } else if (voiceStore.voiceKey && voiceStore.voiceKey.length >= 16) {
    valid = timingSafeKeyEqual(candidate, voiceStore.voiceKey);
  }

  if (!valid) {
    // Re-check Supabase once in case the key was just rotated on another instance
    await loadVoiceStoreFromSupabase("", true);
    if (voiceStore.voiceKeyHash && voiceStore.voiceKeySalt) {
      valid = voiceKeyMatchesHash(candidate, voiceStore.voiceKeySalt, voiceStore.voiceKeyHash);
    }
  }

  if (!valid) {
    return res.status(401).json({ ok: false, error: "Invalid or missing Voice Key." });
  }
  return next();
}

function cleanSpeechText(s, maxLen = 220) {
  return String(s || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeVoiceSnapshot(raw) {
  if (!raw || typeof raw !== "object") return null;
  const clampArr = (a, max) => (Array.isArray(a) ? a.slice(0, max) : []);
  const mealsByDate = {};
  if (raw.mealsByDate && typeof raw.mealsByDate === "object") {
    for (const [d, entry] of Object.entries(raw.mealsByDate).slice(0, 35)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !entry || typeof entry !== "object") continue;
      mealsByDate[d] = {
        skipped: !!entry.skipped,
        pax: Math.max(1, Math.min(20, Math.round(Number(entry.pax) || 2))),
        note: cleanSpeechText(entry.note || "", 120),
        dinners: clampArr(entry.dinners, 4).map((dn) => ({
          name: cleanSpeechText(dn?.name || "", 120),
          isSecond: !!dn?.isSecond,
          done: !!dn?.done,
          coveredBy: cleanSpeechText(dn?.coveredBy || "", 120),
          time: Math.max(0, Math.min(600, Math.round(Number(dn?.time) || 0))),
          ingredients: clampArr(dn?.ingredients, 45).map((ing) => cleanSpeechText(ing, 120)).filter(Boolean),
          steps: clampArr(dn?.steps, 35).map((st) => cleanSpeechText(st, 420)).filter(Boolean),
        })).filter((dn) => dn.name || dn.coveredBy),
        extras: clampArr(entry.extras, 4).map((ex) => ({
          slot: cleanSpeechText(ex?.slot || "", 24),
          name: cleanSpeechText(ex?.name || "", 120),
        })).filter((ex) => ex.slot && ex.name),
      };
    }
  }
  const groceries = clampArr(raw.groceries, 160)
    .map((g) => ({
      name: cleanSpeechText(g?.name || "", 90),
      qty: cleanSpeechText(g?.qty || "", 40),
      cat: cleanSpeechText(g?.cat || "", 32),
      checked: !!g?.checked,
    }))
    .filter((g) => g.name);
  const inventory = clampArr(raw.inventory, 260)
    .map((it) => ({
      name: cleanSpeechText(it?.name || "", 90),
      qty: Number(it?.qty) || 0,
      unit: cleanSpeechText(it?.unit || "", 24),
      zone: cleanSpeechText(it?.zone || "Dry Pantry", 24),
      status: cleanSpeechText(it?.status || "ok", 16),
      label: cleanSpeechText(it?.label || "", 60),
    }))
    .filter((it) => it.name);
  const leftovers = clampArr(raw.leftovers, 40)
    .map((lv) => ({
      name: cleanSpeechText(lv?.name || "", 100),
      pax: Math.max(1, Math.min(20, Math.round(Number(lv?.pax) || 2))),
      portions: Math.max(1, Math.min(30, Math.round(Number(lv?.portions) || 1))),
      storage: lv?.storage === "freezer" ? "freezer" : "fridge",
    }))
    .filter((lv) => lv.name);
  return {
    todayIso: /^\d{4}-\d{2}-\d{2}$/.test(raw.todayIso || "") ? raw.todayIso : "",
    tzOffsetMin: Number.isFinite(Number(raw.tzOffsetMin)) ? Math.max(-840, Math.min(840, Number(raw.tzOffsetMin))) : 0,
    defaultPax: Math.max(1, Math.min(20, Math.round(Number(raw.defaultPax) || 2))),
    syncedAt: new Date().toISOString(),
    mealsByDate,
    groceries,
    inventory,
    leftovers,
  };
}

function householdTodayIso(snap) {
  const off = Number(snap?.tzOffsetMin);
  if (Number.isFinite(off)) {
    // getTimezoneOffset() returns minutes behind UTC (e.g. -480 for UTC+8)
    const d = new Date(Date.now() - off * 60_000);
    return d.toISOString().slice(0, 10);
  }
  return snap?.todayIso || new Date().toISOString().slice(0, 10);
}

function addIsoDays(isoStr, delta) {
  const [y, m, d] = isoStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function weekdayLabel(isoStr, todayIso) {
  if (isoStr === todayIso) return "Today";
  if (isoStr === addIsoDays(todayIso, 1)) return "Tomorrow";
  const [y, m, d] = isoStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
}

function joinSpeechList(items) {
  const list = items.filter(Boolean);
  if (!list.length) return "";
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
}

function describeDayMeals(snap, dateIso, labelWord) {
  const day = snap.mealsByDate?.[dateIso];
  if (!day) {
    return `You don't have anything planned in Mealy for ${labelWord}.`;
  }
  if (day.skipped) {
    return `Cooking is skipped for ${labelWord} in Mealy.${day.note ? ` Note: ${day.note}.` : ""}`;
  }
  const parts = [];
  if (day.dinners?.length) {
    const dinDesc = day.dinners.map((dn) => {
      if (dn.coveredBy) return `${dn.coveredBy} from leftovers`;
      return `${dn.name}${dn.done ? " (already marked cooked)" : ""}`;
    });
    const firstTime = day.dinners[0]?.time ? `, taking about ${day.dinners[0].time} minutes` : "";
    parts.push(`For dinner ${labelWord}, you have ${joinSpeechList(dinDesc)} for ${day.pax} ${day.pax === 1 ? "person" : "people"}${firstTime}.`);
  }
  if (day.extras?.length) {
    const exTxt = day.extras.map((e) => `${e.slot} is ${e.name}`);
    parts.push(`Also planned: ${joinSpeechList(exTxt)}.`);
  }
  if (!parts.length) {
    return `Nothing is scheduled for ${labelWord} yet.`;
  }
  if (day.note) parts.push(`Note: ${day.note}.`);
  return parts.join(" ");
}

function findPrimaryDinner(snap, dateIso) {
  const day = snap?.mealsByDate?.[dateIso];
  if (!day || day.skipped || !Array.isArray(day.dinners) || !day.dinners.length) return null;
  return { day, dinner: day.dinners[0] };
}

function routeNaturalVoiceQuery(qRaw) {
  const q = cleanSpeechText(qRaw || "", 200).toLowerCase();
  if (!q) return { action: "dinner_today" };
  const addMatch = q.match(/\badd\s+(.+?)(?:\s+to\s+(?:my\s+|the\s+)?(?:grocery|groceries|shopping)(?:\s+list)?)?$/i);
  if (addMatch && /\b(add|buy|need|put)\b/.test(q) && /\b(grocery|groceries|shopping|list)\b/.test(q)) {
    return { action: "add_grocery", item: addMatch[1].trim() };
  }
  if (/\badd\s+/.test(q) && !/\b(recipe|dinner|meal)\b/.test(q)) {
    return { action: "add_grocery", item: q.replace(/^.*?\badd\s+/i, "").replace(/\s+to\s+.*$/i, "").trim() };
  }
  const haveMatch = q.match(/\b(?:do we have|have any|got any|check(?: if we have)?|is there any|in (?:the )?(?:pantry|fridge|freezer|inventory))\s+(.+?)\??$/i);
  if (haveMatch) {
    return { action: "check_inventory", item: haveMatch[1].replace(/\b(left|in the fridge|in the pantry|in the freezer|in inventory|at home)\b/gi, "").trim() };
  }
  if (/\b(expir|use soon|going bad|spoil|freshness)\b/.test(q)) return { action: "expiring" };
  if (/\b(mark|finish|finished|done|cooked)\b/.test(q) && /\b(dinner|meal|tonight|today|cooking)\b/.test(q)) return { action: "mark_cooked" };
  if (/\b(next step|continue|what's next|whats next)\b/.test(q)) return { action: "next_step" };
  if (/\b(previous step|go back|last step|prev step)\b/.test(q)) return { action: "prev_step" };
  if (/\b(repeat|say that again|again)\b/.test(q)) return { action: "repeat_step" };
  if (/\b(start cooking|cook mode|step by step|how do i cook|how to cook|steps|instructions)\b/.test(q)) return { action: "start_cooking" };
  if (/\b(ingredient|what do i need|need to cook)\b/.test(q)) return { action: "ingredients" };
  if (/\b(grocery|groceries|shopping list|need to buy|to buy)\b/.test(q)) return { action: "groceries" };
  if (/\b(leftover|cooked food|freezer|ready to eat)\b/.test(q)) return { action: "leftovers" };
  if (/\b(this week|week plan|weekly|menu for the week|next few days|planned this week)\b/.test(q)) return { action: "week_plan" };
  if (/\b(tomorrow)\b/.test(q)) return { action: "dinner_tomorrow" };
  return { action: "dinner_today" };
}

function executeVoiceCommand({ action, item = "", stepParam = "", query = "", sessionStep = null }) {
  if (action === "ask" && query) {
    const routed = routeNaturalVoiceQuery(query);
    action = routed.action;
    if (routed.item && !item) item = routed.item;
  }

  const snap = voiceStore.snapshot;
  if (!snap) {
    return {
      ok: true,
      title: "Mealy Not Synced Yet",
      speech: "Mealy hasn't synced your meal plan to the voice server yet. Open Mealy once while signed in, and I'll be ready right away.",
      keepSession: false,
    };
  }

  const todayIso = householdTodayIso(snap);
  const tomorrowIso = addIsoDays(todayIso, 1);

  if (action === "dinner_today") {
    return {
      ok: true,
      title: "Tonight's Dinner",
      speech: describeDayMeals(snap, todayIso, "today"),
      keepSession: false,
    };
  }

  if (action === "dinner_tomorrow") {
    return {
      ok: true,
      title: "Tomorrow's Meal",
      speech: describeDayMeals(snap, tomorrowIso, "tomorrow"),
      keepSession: false,
    };
  }

  if (action === "week_plan") {
    const lines = [];
    for (let k = 0; k < 7; k++) {
      const dIso = addIsoDays(todayIso, k);
      const day = snap.mealsByDate?.[dIso];
      const lbl = weekdayLabel(dIso, todayIso);
      if (!day) continue;
      if (day.skipped) {
        lines.push(`${lbl} is skipped`);
      } else if (day.dinners?.length) {
        const names = day.dinners.map((dn) => (dn.coveredBy ? `${dn.coveredBy} leftovers` : dn.name));
        lines.push(`${lbl}: ${joinSpeechList(names)}`);
      }
    }
    return {
      ok: true,
      title: "This Week's Plan",
      speech: lines.length
        ? `Here is your menu for the next 7 days. ${lines.join(". ")}.`
        : "You don't have any dinners planned for the next 7 days yet.",
      keepSession: false,
    };
  }

  if (action === "leftovers") {
    const list = snap.leftovers || [];
    if (!list.length) {
      return {
        ok: true,
        title: "Cooked Food & Leftovers",
        speech: "You don't have any cooked food or leftovers logged in Inventory right now.",
        keepSession: false,
      };
    }
    const items = list.slice(0, 6).map(
      (lv) => `${lv.name} in the ${lv.storage}, ${lv.portions} ${lv.portions === 1 ? "meal" : "meals"} for ${lv.pax}`
    );
    return {
      ok: true,
      title: "Cooked Food & Leftovers",
      speech: `You have ${list.length} ready-to-eat ${list.length === 1 ? "dish" : "dishes"}: ${joinSpeechList(items)}.`,
      keepSession: false,
    };
  }

  if (action === "ingredients") {
    const found = findPrimaryDinner(snap, todayIso);
    if (!found) {
      return {
        ok: true,
        title: "Tonight's Ingredients",
        speech: "There's no dinner scheduled for today, so there are no ingredients to read.",
        keepSession: false,
      };
    }
    const { day, dinner } = found;
    if (dinner.coveredBy && !dinner.ingredients?.length) {
      return {
        ok: true,
        title: "Tonight's Dinner",
        speech: `Tonight is covered by ${dinner.coveredBy} from your leftovers, so no cooking ingredients are needed.`,
        keepSession: false,
      };
    }
    const ings = dinner.ingredients || [];
    if (!ings.length) {
      return {
        ok: true,
        title: dinner.name,
        speech: `I couldn't find an ingredient list for ${dinner.name}.`,
        keepSession: false,
      };
    }
    return {
      ok: true,
      title: `Ingredients for ${dinner.name}`,
      speech: `For ${dinner.name} for ${day.pax}, you need ${joinSpeechList(ings)}.`,
      keepSession: false,
    };
  }

  if (["start_cooking", "next_step", "prev_step", "repeat_step", "step"].includes(action)) {
    const found = findPrimaryDinner(snap, todayIso);
    const steps = found?.dinner?.steps?.length
      ? found.dinner.steps
      : voiceStore.cookSession?.steps || [];
    const dishName = found?.dinner?.name || voiceStore.cookSession?.dishName || "tonight's dinner";
    if (!steps.length) {
      return {
        ok: true,
        title: "Step-by-Step Cooking",
        speech: found
          ? `Tonight's dinner is ${dishName}, which doesn't have built-in cooking steps saved yet. Open the recipe link in Mealy to follow along.`
          : "There's no dinner planned for today to cook step-by-step.",
        keepSession: false,
      };
    }

    let idx = Number.isInteger(sessionStep) ? sessionStep : (voiceStore.cookSession?.dishName === dishName ? voiceStore.cookSession.stepIndex : 0);
    if (action === "start_cooking") {
      idx = 0;
    } else if (action === "next_step") {
      idx = idx + 1;
    } else if (action === "prev_step") {
      idx = Math.max(0, idx - 1);
    } else if (action === "step") {
      const sp = String(stepParam || "").trim().toLowerCase();
      if (sp === "next") idx = idx + 1;
      else if (sp === "prev" || sp === "previous") idx = Math.max(0, idx - 1);
      else if (sp === "repeat") idx = Math.max(0, Math.min(steps.length - 1, idx));
      else if (/^\d+$/.test(sp)) idx = Math.max(0, Math.min(steps.length - 1, Number(sp) - 1));
    }

    if (idx >= steps.length) {
      voiceStore.cookSession = { dishName, steps, stepIndex: steps.length - 1, updatedAt: Date.now() };
      persistVoiceStore();
      return {
        ok: true,
        title: `Finished ${dishName}`,
        speech: `That was the final step for ${dishName}! Say "mark dinner as cooked" when you're ready to update your inventory.`,
        stepIndex: steps.length - 1,
        keepSession: false,
      };
    }

    idx = Math.max(0, Math.min(steps.length - 1, idx));
    voiceStore.cookSession = { dishName, steps, stepIndex: idx, updatedAt: Date.now() };
    persistVoiceStore();

    const prefix =
      action === "start_cooking"
        ? `Let's cook ${dishName}. There are ${steps.length} steps. Step 1: `
        : `Step ${idx + 1} of ${steps.length}: `;
    const suffix = idx < steps.length - 1 ? " Say next step or repeat when ready." : " That's the last step!";
    return {
      ok: true,
      title: `${dishName} · Step ${idx + 1}/${steps.length}`,
      speech: `${prefix}${steps[idx]}${suffix}`,
      stepIndex: idx,
      totalSteps: steps.length,
      keepSession: idx < steps.length - 1,
    };
  }

  if (action === "mark_cooked") {
    const found = findPrimaryDinner(snap, todayIso);
    if (!found) {
      return {
        ok: true,
        title: "Mark Dinner Cooked",
        speech: "There's no dinner scheduled for today to mark as cooked.",
        keepSession: false,
      };
    }
    if (found.dinner.done) {
      return {
        ok: true,
        title: "Already Cooked",
        speech: `${found.dinner.name} is already marked cooked for today.`,
        keepSession: false,
      };
    }
    found.dinner.done = true;
    voiceStore.pending.push({
      id: crypto.randomBytes(8).toString("hex"),
      type: "mark_cooked",
      date: todayIso,
      dishName: found.dinner.name,
      at: new Date().toISOString(),
    });
    if (voiceStore.pending.length > 50) voiceStore.pending = voiceStore.pending.slice(-50);
    persistVoiceStore();
    return {
      ok: true,
      title: "Marked Cooked",
      speech: `Done! I marked ${found.dinner.name} as cooked. Your inventory will deduct automatically the next time Mealy syncs.`,
      keepSession: false,
    };
  }

  if (action === "groceries") {
    const remaining = (snap.groceries || []).filter((g) => !g.checked);
    if (!remaining.length) {
      return {
        ok: true,
        title: "Grocery List",
        speech: "Your Mealy grocery list is completely checked off — nothing left to buy!",
        keepSession: false,
      };
    }
    const shown = remaining.slice(0, 12).map((g) => (g.qty ? `${g.name} (${g.qty})` : g.name));
    const more = remaining.length > 12 ? ` Plus ${remaining.length - 12} more items in the app.` : "";
    return {
      ok: true,
      title: `Grocery List (${remaining.length} left)`,
      speech: `You have ${remaining.length} ${remaining.length === 1 ? "item" : "items"} left on your grocery list: ${joinSpeechList(shown)}.${more}`,
      keepSession: false,
    };
  }

  if (action === "add_grocery") {
    const cleanItem = cleanSpeechText(item, 80);
    if (!cleanItem) {
      return {
        ok: true,
        title: "Add to Groceries",
        speech: "What item would you like me to add to your Mealy grocery list?",
        keepSession: true,
      };
    }
    const exists = (snap.groceries || []).some((g) => !g.checked && g.name.toLowerCase() === cleanItem.toLowerCase());
    if (!exists) {
      snap.groceries = Array.isArray(snap.groceries) ? snap.groceries : [];
      snap.groceries.push({ name: cleanItem, qty: "1 pc", cat: "Other", checked: false });
    }
    voiceStore.pending.push({
      id: crypto.randomBytes(8).toString("hex"),
      type: "add_grocery",
      item: cleanItem,
      at: new Date().toISOString(),
    });
    if (voiceStore.pending.length > 50) voiceStore.pending = voiceStore.pending.slice(-50);
    persistVoiceStore();
    return {
      ok: true,
      title: "Added to Grocery List",
      speech: `Added ${cleanItem} to your Mealy grocery list.`,
      keepSession: false,
    };
  }

  if (action === "check_inventory") {
    const needle = cleanSpeechText(item, 80).toLowerCase();
    if (!needle) {
      return {
        ok: true,
        title: "Check Inventory",
        speech: "Which ingredient would you like me to check in your kitchen inventory?",
        keepSession: true,
      };
    }
    const tokens = needle.split(/\s+/).filter(Boolean);
    const matches = (snap.inventory || []).filter((it) => {
      const hay = it.name.toLowerCase();
      return hay.includes(needle) || needle.includes(hay) || tokens.every((t) => hay.includes(t));
    });
    if (!matches.length) {
      return {
        ok: true,
        title: `Inventory: ${item}`,
        speech: `I didn't find ${cleanSpeechText(item, 60)} in your Mealy inventory.`,
        keepSession: false,
      };
    }
    const desc = matches.slice(0, 4).map((m) => {
      const fresh = m.label ? `, ${m.label}` : "";
      return `${m.qty} ${m.unit} of ${m.name} in the ${m.zone}${fresh}`;
    });
    return {
      ok: true,
      title: `Inventory: ${matches[0].name}`,
      speech: `Yes! You have ${joinSpeechList(desc)}.`,
      keepSession: false,
    };
  }

  if (action === "expiring") {
    const soon = (snap.inventory || []).filter((it) => it.status === "expired" || it.status === "soon");
    if (!soon.length) {
      return {
        ok: true,
        title: "Use Soon",
        speech: "Good news! Nothing in your Mealy inventory is expiring or needs to be used soon right now.",
        keepSession: false,
      };
    }
    const list = soon.slice(0, 8).map((it) => `${it.name}${it.label ? ` (${it.label})` : ""}`);
    const more = soon.length > 8 ? ` And ${soon.length - 8} more in the app.` : "";
    return {
      ok: true,
      title: `Use Soon (${soon.length})`,
      speech: `You have ${soon.length} ${soon.length === 1 ? "item" : "items"} to use soon: ${joinSpeechList(list)}.${more}`,
      keepSession: false,
    };
  }

  return {
    ok: true,
    title: "Mealy Voice Help",
    speech: "You can ask Mealy what's for dinner today, tomorrow, or this week, check leftovers, read tonight's ingredients, cook step-by-step, mark dinner cooked, check or add groceries, check if you have an ingredient, or ask what needs to be used soon.",
    keepSession: false,
  };
}

const VOICE_ADMIN_EMAIL = "eloraireneisrael@gmail.com";

function requireVoiceAdmin(req, res, next) {
  const email = String(req.user?.email || "").trim().toLowerCase();
  if (email !== VOICE_ADMIN_EMAIL) {
    return res.status(403).json({ error: "Voice developer setup is restricted to the app owner." });
  }
  return next();
}

// Authenticated household voice configuration & sync routes
app.get("/api/voice/config", requireFamilyAuth, requireVoiceAdmin, async (req, res) => {
  const token = extractBearerToken(req);
  const info = await getOrCreateVoiceKey(token);
  return res.json({
    ok: true,
    voiceKey: info.voiceKey,
    keyConfigured: info.keyConfigured,
    keyHint: info.keyHint,
    pinnedEnv: info.pinnedEnv,
    persisted: info.persisted,
    syncedAt: voiceStore.snapshot?.syncedAt || null,
    pendingCount: voiceStore.pending.length,
  });
});

app.post("/api/voice/rotate", requireFamilyAuth, requireVoiceAdmin, async (req, res) => {
  if (String(process.env.MEALY_VOICE_KEY || "").trim().length >= 16) {
    return res.status(400).json({ error: "Voice key is pinned via server environment variable." });
  }
  const token = extractBearerToken(req);
  await loadVoiceStoreFromSupabase(token, false);
  const fresh = crypto.randomBytes(24).toString("base64url");
  setNewVoiceKey(fresh);
  const persisted = await persistVoiceStore(token);
  return res.json({
    ok: true,
    voiceKey: fresh,
    keyConfigured: true,
    keyHint: voiceStore.voiceKeyHint,
    persisted: !!persisted,
  });
});

app.post("/api/voice/sync", requireFamilyAuth, async (req, res) => {
  const clean = sanitizeVoiceSnapshot(req.body);
  if (!clean) return res.status(400).json({ error: "Invalid voice snapshot payload." });
  const token = extractBearerToken(req);
  await loadVoiceStoreFromSupabase(token, false);
  voiceStore.snapshot = clean;
  const persisted = await persistVoiceStore(token);
  return res.json({
    ok: true,
    syncedAt: clean.syncedAt,
    pendingCount: voiceStore.pending.length,
    persisted: !!persisted,
  });
});

app.get("/api/voice/pending", requireFamilyAuth, async (req, res) => {
  const token = extractBearerToken(req);
  await loadVoiceStoreFromSupabase(token, false);
  return res.json({ ok: true, items: voiceStore.pending.slice() });
});

app.post("/api/voice/pending/ack", requireFamilyAuth, async (req, res) => {
  const token = extractBearerToken(req);
  await loadVoiceStoreFromSupabase(token, false);
  const ids = Array.isArray(req.body?.ids) ? new Set(req.body.ids.map((x) => String(x || ""))) : null;
  if (!ids || !ids.size) return res.json({ ok: true, remaining: voiceStore.pending.length });
  voiceStore.pending = voiceStore.pending.filter((it) => !ids.has(String(it.id)));
  await persistVoiceStore(token);
  return res.json({ ok: true, remaining: voiceStore.pending.length });
});

// Siri Shortcuts & universal voice endpoint (GET or POST)
function handleVoiceRequest(req, res) {
  const src = req.method === "POST" ? { ...(req.query || {}), ...(req.body || {}) } : req.query || {};
  const action = cleanSpeechText(src.action || (src.q ? "ask" : "dinner_today"), 40).toLowerCase();
  const item = cleanSpeechText(src.item || src.ingredient || "", 80);
  const stepParam = cleanSpeechText(src.step || "", 16);
  const query = cleanSpeechText(src.q || src.query || "", 200);
  const result = executeVoiceCommand({ action, item, stepParam, query });
  const fmt = String(src.format || "").toLowerCase();
  res.setHeader("Cache-Control", "no-store");
  if (fmt === "text" || fmt === "plain") {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.send(result.speech);
  }
  return res.json(result);
}

app.get("/api/voice", requireVoiceKey, handleVoiceRequest);
app.post("/api/voice", requireVoiceKey, handleVoiceRequest);

// Alexa Custom Skill webhook endpoint (GET health check + POST Alexa JSON)
app.get("/api/alexa", requireVoiceKey, (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  return res.json({
    ok: true,
    service: "Mealy Alexa Skill Endpoint",
    ready: true,
    synced: !!voiceStore.snapshot,
    syncedAt: voiceStore.snapshot?.syncedAt || null,
  });
});

app.post("/api/alexa", requireVoiceKey, (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const reqType = body.request?.type || "";
  const sessionAttrs =
    body.session?.attributes && typeof body.session.attributes === "object"
      ? { ...body.session.attributes }
      : {};

  const buildAlexa = (speech, title = "Mealy", keepOpen = false, attrs = sessionAttrs) => ({
    version: "1.0",
    sessionAttributes: attrs,
    response: {
      outputSpeech: { type: "PlainText", text: speech },
      card: { type: "Simple", title, content: speech },
      ...(keepOpen
        ? {
            reprompt: {
              outputSpeech: {
                type: "PlainText",
                text: "Say next step, repeat step, previous step, or stop.",
              },
            },
          }
        : {}),
      shouldEndSession: !keepOpen,
    },
  });

  if (reqType === "SessionEndedRequest") {
    return res.json({ version: "1.0", response: { shouldEndSession: true } });
  }

  if (reqType === "LaunchRequest") {
    const out = executeVoiceCommand({ action: "dinner_today" });
    return res.json(
      buildAlexa(
        `Welcome to Mealy. ${out.speech} You can also ask for ingredients, start cooking, or check your grocery list.`,
        "Mealy",
        true
      )
    );
  }

  if (reqType === "IntentRequest") {
    const intentName = String(body.request?.intent?.name || "");
    const slots = body.request?.intent?.slots || {};
    const slotVal = (name) => cleanSpeechText(slots?.[name]?.value || "", 80);

    if (intentName === "AMAZON.StopIntent" || intentName === "AMAZON.CancelIntent") {
      return res.json(buildAlexa("Goodbye from Mealy! Happy cooking.", "Mealy", false));
    }
    if (intentName === "AMAZON.HelpIntent") {
      const out = executeVoiceCommand({ action: "help" });
      return res.json(buildAlexa(out.speech, out.title, true));
    }

    const intentMap = {
      GetDinnerTodayIntent: () => executeVoiceCommand({ action: "dinner_today" }),
      GetDinnerTomorrowIntent: () => executeVoiceCommand({ action: "dinner_tomorrow" }),
      GetWeekPlanIntent: () => executeVoiceCommand({ action: "week_plan" }),
      GetLeftoversIntent: () => executeVoiceCommand({ action: "leftovers" }),
      GetIngredientsIntent: () => executeVoiceCommand({ action: "ingredients" }),
      StartCookingIntent: () => executeVoiceCommand({ action: "start_cooking", sessionStep: 0 }),
      NextStepIntent: () =>
        executeVoiceCommand({
          action: "next_step",
          sessionStep: Number.isInteger(sessionAttrs.stepIndex) ? sessionAttrs.stepIndex : null,
        }),
      PreviousStepIntent: () =>
        executeVoiceCommand({
          action: "prev_step",
          sessionStep: Number.isInteger(sessionAttrs.stepIndex) ? sessionAttrs.stepIndex : null,
        }),
      RepeatStepIntent: () =>
        executeVoiceCommand({
          action: "repeat_step",
          sessionStep: Number.isInteger(sessionAttrs.stepIndex) ? sessionAttrs.stepIndex : null,
        }),
      MarkCookedIntent: () => executeVoiceCommand({ action: "mark_cooked" }),
      GetGroceriesIntent: () => executeVoiceCommand({ action: "groceries" }),
      AddGroceryIntent: () => executeVoiceCommand({ action: "add_grocery", item: slotVal("item") }),
      CheckInventoryIntent: () => executeVoiceCommand({ action: "check_inventory", item: slotVal("ingredient") || slotVal("item") }),
      GetExpiringIntent: () => executeVoiceCommand({ action: "expiring" }),
    };

    const handler = intentMap[intentName];
    if (handler) {
      const out = handler();
      if (Number.isInteger(out.stepIndex)) sessionAttrs.stepIndex = out.stepIndex;
      return res.json(buildAlexa(out.speech, out.title || "Mealy", !!out.keepSession, sessionAttrs));
    }

    const fallbackOut = executeVoiceCommand({ action: "help" });
    return res.json(buildAlexa(fallbackOut.speech, "Mealy", true));
  }

  return res.json(buildAlexa("Sorry, I didn't understand that Mealy request.", "Mealy", false));
});

const sendIndex = (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(__dirname, "index.html"));
};

app.get(["/", "/index.html", "/tips"], sendIndex);
app.use(express.static(path.join(__dirname, "public")));
app.use(express.static(__dirname));
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
app.use(sendIndex);

const server = app.listen(PORT, HOST, () => {
  console.log(`Mealy server listening on http://${HOST}:${PORT}`);
  loadVoiceStoreFromSupabase("", true).catch(() => {});
});
server.requestTimeout = 300_000;
server.headersTimeout = 65_000;
