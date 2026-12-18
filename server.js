import express from "express";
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

app.get("/sw.js", (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "public", "sw.js"));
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

const LEGAL_STYLE = `body{margin:0;background:#F2F2F7;color:#1C1C1E;font:400 16px/1.6 -apple-system,BlinkMacSystemFont,"SF Pro Text","DM Sans",system-ui,sans-serif;padding:24px 16px 64px}@media(prefers-color-scheme:dark){body{background:#000;color:#F5F5F7}.card{background:#1C1C1E;border-color:rgba(255,255,255,.12)}a{color:#4FD1C5}}main{max-width:720px;margin:0 auto}.card{background:#fff;border:1px solid rgba(60,60,67,.12);border-radius:18px;padding:22px 20px;box-shadow:0 2px 10px rgba(0,0,0,.04)}h1{margin:0 0 8px;font-size:28px;letter-spacing:-.02em}h2{margin:22px 0 6px;font-size:18px}p,li{margin:6px 0}ul{padding-left:20px}a{color:#0A7B74;text-decoration:none;font-weight:600}.meta{color:#6E6E73;font-size:13.5px;margin-bottom:18px}`;

app.get("/privacy", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Privacy Policy — Mealy</title><style>${LEGAL_STYLE}</style></head><body><main><div class="card"><p><a href="/">← Back to Mealy</a></p><h1>Privacy Policy</h1><p class="meta">Effective date: December 2026 · Mealy</p><p>Mealy is a private family meal planner, grocery list, and kitchen inventory app. We collect only the minimum data needed to run your household planner and use zero third-party AI or advertising trackers.</p><h2>1. Information We Collect</h2><ul><li><strong>Account information:</strong> When you sign in with Google via Supabase Authentication, we receive your name, email address, and profile identifier to verify household access and label edits.</li><li><strong>Household planning data:</strong> Menus, recipes, pantry inventory, expiry dates, grocery checklists, food logs, and optional uploaded dish photos that you enter into the app.</li><li><strong>Camera &amp; Photos (optional):</strong> Accessed only when you tap to scan a barcode locally on your device or upload your own dish photo. Barcode numbers are looked up against the open Open Food Facts database; camera frames are never sent to AI models or third-party ad networks.</li></ul><h2>2. How We Use Data</h2><ul><li>Sync meal plans, grocery lists, recipes, and pantry items across your invited household members.</li><li>Look up barcode product metadata via Open Food Facts and read public factual ingredient metadata from recipe links you choose to import.</li><li>We do <strong>not</strong> sell personal data, run third-party ad trackers, or send your data to third-party AI providers.</li></ul><h2>3. Data Retention &amp; Account Deletion</h2><p>You can export all of your data or permanently delete your account access and household data at any time directly inside the app under <strong>Settings → Privacy &amp; Account → Delete account &amp; data</strong>, or by emailing the household administrator.</p><h2>4. Disclaimers</h2><p>Calorie, macronutrient, and Philippine peso (₱) cost figures are rough informational estimates only and are not medical, nutritional, or financial advice. Always verify allergen and food-safety expiry information directly on product packaging.</p><h2>5. Contact</h2><p>For privacy or data requests, contact <a href="mailto:eloraireneisrael@gmail.com">eloraireneisrael@gmail.com</a>.</p></div></main></body></html>`);
});

app.get("/terms", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Terms of Use — Mealy</title><style>${LEGAL_STYLE}</style></head><body><main><div class="card"><p><a href="/">← Back to Mealy</a></p><h1>Terms of Use</h1><p class="meta">Effective date: December 2026 · Mealy</p><h2>1. Household &amp; Personal Use</h2><p>Mealy is provided for personal and household meal planning, recipe organization, pantry tracking, and grocery management. Access is limited to authorized household accounts.</p><h2>2. Nutritional, Allergen &amp; Food Safety Notice</h2><p>Recipes, ingredient substitutions, expiry reminders, calorie/macro estimates, and cost estimates are provided for general convenience only. You are solely responsible for checking food allergies, safe cooking temperatures, and actual product expiration dates.</p><h2>3. Recipe Links &amp; Intellectual Property</h2><p>You retain ownership of original recipes, notes, and photos you add. When you import a recipe link, Mealy extracts only factual ingredient and timing metadata and links directly to the original publisher for full cooking instructions. Mealy does not copy third-party recipe prose or publisher photography. Sign-in and cloud sync are powered by Google and Supabase, and barcode lookups use Open Food Facts.</p><h2>4. Account Termination &amp; Data Deletion</h2><p>You may stop using Mealy and delete your account data at any time from <strong>Settings → Privacy &amp; Account</strong>.</p><h2>5. Contact</h2><p>Questions about these terms? Email <a href="mailto:eloraireneisrael@gmail.com">eloraireneisrael@gmail.com</a>.</p></div></main></body></html>`);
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
    "User-Agent": "Mozilla/5.0 (compatible; MealyRecipeClipper/1.0; +https://mealy.app)",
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

const WIKI_HEADERS = { "User-Agent": "MealyDinnerPlanner/1.0 (https://github.com/rinisrael/mealy)" };
const BAD_IMG_RE = /(logo|icon|flag|map|diagram|coat_of_arms|signature|chart|graph|silhouette|emblem|banner|placeholder|illustration|drawing|sketch|clipart|cartoon|vector|infographic|nutrition|schematic|coronavirus|pandemic|landmark|school_children|church|building|street|plaza|festival|portrait|statue|bridge|highway|hospital|municipality|hall|park|cathedral)/i;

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
  "sinigang na tuna": ["intitle:sinigang intitle:tuna", "Tuna Sinigang"],
  "tuna sinigang": ["intitle:sinigang intitle:tuna", "Tuna Sinigang"],
  "sinigang na bangus": ["intitle:sinigang intitle:bangus", "Sinigang na Bangus"],
  "bangus sinigang": ["intitle:sinigang intitle:bangus", "Sinigang na Bangus"],
  "sinigang na pork": ["intitle:sinigang intitle:baboy", "intitle:sinigang intitle:pork", "Pork Sinigang"],
  "pork sinigang": ["intitle:sinigang intitle:pork", "intitle:sinigang intitle:baboy", "Pork Sinigang"],
  "sinigang na baboy": ["intitle:sinigang intitle:baboy", "intitle:sinigang intitle:pork"],
  "sinigang na shrimp": ["intitle:sinigang intitle:shrimp", "intitle:sinigang intitle:hipon", "Shrimp Sinigang"],
  "shrimp sinigang": ["intitle:sinigang intitle:shrimp", "intitle:sinigang intitle:hipon", "Shrimp Sinigang"],
  "sinigang na hipon": ["intitle:sinigang intitle:hipon", "intitle:sinigang intitle:shrimp"],
  "sinigang na beef": ["intitle:sinigang intitle:baka", "Sinigang na Baka"],
  "beef sinigang": ["intitle:sinigang intitle:baka", "Sinigang na Baka"],
  "sinigang na baka": ["intitle:sinigang intitle:baka", "Sinigang na Baka"],
};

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

async function searchWikipediaImages(query, thumbSize = 800) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=pageimages|info&piprop=thumbnail&pithumbsize=${thumbSize}&inprop=url&format=json`;
  const r = await fetch(url, { headers: WIKI_HEADERS });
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
}

async function searchCommonsImages(query, thumbSize = 800) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=12&prop=imageinfo&iiprop=url|mime&iiurlwidth=${thumbSize}&format=json`;
  const r = await fetch(url, { headers: WIKI_HEADERS });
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
}

function buildPhotoQueries(name, cuisine) {
  const clean = String(name || "").replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
  const low = clean.toLowerCase();
  const base = clean.replace(/\b(with|and|in|on|style|no-bake|quick|easy|homemade|malapot na|fillet|steak|ribs|belly|breast|thighs|short|thin sliced)\b/gi, " ").replace(/\s+/g, " ").trim();
  const words = base.split(" ").filter((w) => w.length > 1 && w.toLowerCase() !== "na");
  const queries = [];
  if (DISH_QUERY_HINTS[low]) queries.push(...DISH_QUERY_HINTS[low]);
  if (DISH_QUERY_HINTS[base.toLowerCase()]) queries.push(...DISH_QUERY_HINTS[base.toLowerCase()]);
  if (words.length >= 2) queries.push(words.slice(0, 3).map((w) => `intitle:${w}`).join(" "));
  queries.push(clean);
  if (base && base !== clean) queries.push(base);
  if (words.length >= 2) queries.push(words.slice(0, 2).join(" "));
  if (words.length >= 3) queries.push(words.slice(-2).join(" "));
  if (cuisine) queries.push(`${words.slice(0, 2).join(" ") || clean} ${cuisine} dish`);
  if (words.length >= 1) queries.push(words[0]);
  return [...new Set(queries.filter(Boolean))];
}

app.get("/api/dish-photo", requireFamilyAuth, async (req, res) => {
  try {
    const name = String(req.query.name || "").trim();
    const cuisine = String(req.query.cuisine || "").trim();
    const offset = Math.max(0, Number(req.query.offset) || 0);
    if (!name) {
      return res.status(400).json({ error: "Dish name is required." });
    }
    const lowName = name.toLowerCase().replace(/\s+/g, " ");
    const curated = CURATED_DISH_PHOTOS[lowName];
    if (curated && offset === 0) {
      return res.json({ ...curated, total: 1 });
    }
    const cacheKey = `${lowName}|${cuisine.toLowerCase()}`;
    let candidates = photoCache.get(cacheKey)?.items;

    if (!candidates) {
      const seen = new Set();
      const collected = [];
      const dishWords = lowName.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !["with", "and", "the", "for", "fillet", "steak"].includes(w));
      const queries = buildPhotoQueries(name, cuisine);
      for (const q of queries) {
        if (collected.length >= 6) break;
        const isIntitle = q.includes("intitle:");
        const [commonsRes, wikiRes] = await Promise.allSettled([
          searchCommonsImages(isIntitle ? q : `${q} food`),
          isIntitle ? Promise.resolve([]) : searchWikipediaImages(`${q} food`),
        ]);
        const merged = [
          ...(commonsRes.status === "fulfilled" ? commonsRes.value : []),
          ...(wikiRes.status === "fulfilled" ? wikiRes.value : []),
        ].sort((a, b) => (scoreTitleMatch(b.title, dishWords) - scoreTitleMatch(a.title, dishWords)) || (isPhotoExt(a.url) - isPhotoExt(b.url)));
        for (const item of merged) {
          if (!seen.has(item.url)) {
            seen.add(item.url);
            collected.push(item);
          }
        }
      }
      candidates = collected;
      photoCache.set(cacheKey, { items: candidates, at: Date.now() });
    }

    if (!candidates.length) {
      return res.status(404).json({ error: "No web photo found for this dish." });
    }
    const pick = candidates[offset % candidates.length];
    return res.json({
      url: pick.url,
      sourceUrl: pick.sourceUrl,
      title: pick.title,
      total: candidates.length,
    });
  } catch (err) {
    return res.status(502).json({ error: "Could not fetch web photo." });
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

function cleanItemQuery(name) {
  const base = String(name || "")
    .toLowerCase()
    .split(",")[0]
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(uncooked|thin sliced|canned|frozen|grated|plain|firm|dried|mixed|cooking|all-purpose|small pack|jar)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return ITEM_ALIASES[base] || base || String(name || "").trim();
}

async function resolveItemPhoto(name) {
  const q = cleanItemQuery(name);
  const ck = "item:" + q;
  const hit = photoCache.get(ck);
  if (hit !== undefined) return hit.url || "";
  try {
    let list = await searchWikipediaImages(q, 240);
    if (!list.length) list = await searchCommonsImages(`${q} food ingredient`, 240);
    const url = list[0]?.url || "";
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
      ]);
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

const sendIndex = (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(__dirname, "index.html"));
};

app.get(["/", "/index.html"], sendIndex);
app.use(express.static(path.join(__dirname, "public")));
app.use(express.static(__dirname));
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
app.use(sendIndex);

const server = app.listen(PORT, HOST, () => {
  console.log(`Mealy server listening on http://${HOST}:${PORT}`);
});
server.requestTimeout = 300_000;
server.headersTimeout = 65_000;
