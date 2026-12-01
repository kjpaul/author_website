// Cloud Functions for pauldejong.com.
//
// subscribe: receives a POST from the notify-me form on the Volume I hub page
// and adds the reader to one or more MailerLite groups. MailerLite is configured
// for account-level double opt-in, so creating the subscriber triggers the
// confirmation email; on confirm the reader lands on the URL configured in the
// MailerLite double opt-in settings (https://pauldejong.com/thanks/).
//
// Secrets (configure once, then redeploy):
//   firebase functions:secrets:set MAILERLITE_API_KEY
//
// Environment parameters (configure in .env or via
// `firebase functions:config:set` style; here we read from process.env):
//   MAILERLITE_GROUP_VOL1      - group ID for "Volume I release" checkbox
//   MAILERLITE_GROUP_VOL23     - group ID for "Volumes II and III release"
//   MAILERLITE_GROUP_PROGRESS  - group ID for "Occasional progress notes"
//
// Deploy:
//   firebase deploy --only functions:subscribe
//
// Local test:
//   firebase emulators:start --only functions,hosting
//   curl -X POST http://127.0.0.1:5001/<project>/us-central1/subscribe \
//     -H 'Content-Type: application/json' \
//     -d '{"email":"test@example.com","groups":["vol1"]}'

// Runtime is pinned to Node.js 22 in firebase.json ("runtime") and package.json
// ("engines"); keep them in sync — firebase.json wins if they differ.
const { onRequest } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const { logger } = require("firebase-functions");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const admin = require("firebase-admin");

admin.initializeApp();

const MAILERLITE_API_KEY = defineSecret("MAILERLITE_API_KEY");
const TURNSTILE_SECRET_KEY = defineSecret("TURNSTILE_SECRET_KEY");
// Signs the links to /lists/ (see "Manage email lists" below).
const LISTS_SIGNING_KEY = defineSecret("LISTS_SIGNING_KEY");
// Gmail app password: the errata and advance-copy notices, and the lists link.
const GMAIL_APP_PASSWORD = defineSecret("GMAIL_APP_PASSWORD");

const CHECKBOX_TO_GROUP_ENV = {
  vol1: "MAILERLITE_GROUP_VOL1",
  vol23: "MAILERLITE_GROUP_VOL23",
  progress: "MAILERLITE_GROUP_PROGRESS",
  blog: "MAILERLITE_GROUP_BLOG",
  arc: "MAILERLITE_GROUP_ARC",
};

const ALLOWED_ORIGINS = [
  "https://pauldejong.com",
  "https://www.pauldejong.com",
  "http://127.0.0.1:8000",
  "http://localhost:8000",
  "http://127.0.0.1:5000",
  "http://localhost:5000",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolveGroupIds(keys) {
  const out = [];
  for (const key of keys) {
    const envName = CHECKBOX_TO_GROUP_ENV[key];
    if (!envName) continue;
    const groupId = process.env[envName];
    if (groupId) out.push(groupId);
  }
  return out;
}

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Vary", "Origin");
  }
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");
  res.set("Access-Control-Max-Age", "3600");
}

exports.subscribe = onRequest(
  {
    region: "us-central1",
    secrets: [MAILERLITE_API_KEY, TURNSTILE_SECRET_KEY, LISTS_SIGNING_KEY, GMAIL_APP_PASSWORD],
    maxInstances: 5,
  },
  async (req, res) => {
    setCors(req, res);

    if (req.method === "OPTIONS") {
      res.status(204).send("");
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ error: "method_not_allowed" });
      return;
    }

    // This grandfathered-public function also serves errata submissions
    // (POST /api/submit-errata). A new function can't be made public because of
    // the org's Domain Restricted Sharing policy, so errata rides on this one.
    // Dispatch by payload shape: errata carries `book`/`turnstileToken`.
    if (req.body && typeof req.body.kind === "string" && req.body.kind.startsWith("lists_")) {
      await handleLists(req, res);
      return;
    }
    if (req.body && req.body.kind === "arc") {
      await handleArcSubmit(req, res);
      return;
    }
    // An erratum always carries `book`. (The sign-up form now carries a Turnstile
    // token too, so the token alone no longer marks an erratum.)
    if (req.body && req.body.book !== undefined) {
      await handleErrataSubmit(req, res);
      return;
    }

    const body = req.body || {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const selected = Array.isArray(body.groups) ? body.groups : [];

    // The sign-up form is checked like the other forms. Without this, a script
    // can post any address here and MailerLite emails that person a
    // confirmation they never asked for.
    if (typeof body.website === "string" && body.website.trim() !== "") {
      res.status(200).json({ ok: true });
      return;
    }
    const signupToken = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
    if (!signupToken) {
      res.status(400).json({ error: "captcha_missing" });
      return;
    }
    if (!(await verifyTurnstile(signupToken, TURNSTILE_SECRET_KEY.value(), req.headers["cf-connecting-ip"] || ""))) {
      res.status(403).json({ error: "captcha_failed" });
      return;
    }

    if (!EMAIL_RE.test(email) || email.length > 254) {
      res.status(400).json({ error: "invalid_email" });
      return;
    }

    const groupIds = resolveGroupIds(selected);
    if (groupIds.length === 0) {
      res.status(400).json({ error: "no_groups_selected" });
      return;
    }

    try {
      // An address MailerLite already knows (see signupExisting).
      const known = await signupExisting(email, groupIds, null, false);
      if (known === "added") {
        logger.info("subscribe_ok_existing", { email_hash: hashEmail(email), groups: groupIds.length });
        res.status(200).json({ ok: true });
        return;
      }
      if (known === "failed") {
        res.status(502).json({ error: "upstream_failed" });
        return;
      }

      const upstream = await fetch(
        "https://connect.mailerlite.com/api/subscribers",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${MAILERLITE_API_KEY.value()}`,
          },
          body: JSON.stringify({
            email,
            groups: groupIds,
            status: "unconfirmed",
          }),
        }
      );

      if (!upstream.ok) {
        const text = await upstream.text();
        logger.error("mailerlite_subscribe_failed", {
          status: upstream.status,
          body: text.slice(0, 500),
        });
        res.status(502).json({ error: "upstream_failed" });
        return;
      }

      await saveListsToken(email, upstream);
      logger.info("subscribe_ok", { email_hash: hashEmail(email), groups: groupIds.length });
      res.status(200).json({ ok: true });
    } catch (err) {
      logger.error("subscribe_exception", { message: err && err.message });
      res.status(500).json({ error: "internal" });
    }
  }
);

function hashEmail(email) {
  // Tiny non-cryptographic hash used only for log correlation;
  // we do not want to log PII in cleartext.
  let h = 0;
  for (let i = 0; i < email.length; i++) {
    h = (h * 31 + email.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(16);
}

// --- Errata submission ------------------------------------------------------
// Errata come in through the public `subscribe` function above, which routes
// POST /api/submit-errata here. We can't make a dedicated function public: the
// org's Domain Restricted Sharing policy blocks granting allUsers to new
// services, and `subscribe` is grandfathered-public, so errata rides on it.
// This handler verifies a Cloudflare Turnstile token and a honeypot field, then
// writes the doc with the Admin SDK. Firestore rules forbid direct client
// writes, so this is the only way in, which keeps the spam bots out.
//
// Setup: create a Turnstile widget at dash.cloudflare.com (site key goes in
// templates/pages/errata.html), then
// `firebase functions:secrets:set TURNSTILE_SECRET_KEY`.

const ERRATA_MAX = { book: 100, page: 200, quote: 4000, description: 4000, email: 254, name: 100 };

// Called by `subscribe` when the payload looks like an erratum. CORS, OPTIONS,
// and the POST check are already handled by the caller.
async function handleErrataSubmit(req, res) {
  const body = req.body || {};

  // Honeypot: a hidden field real users never fill. If it has content it's a
  // bot; return a fake success so it doesn't learn to adapt.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    res.status(200).json({ ok: true });
    return;
  }

  // Verify the Cloudflare Turnstile token.
  const token = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
  if (!token) {
    res.status(400).json({ error: "captcha_missing" });
    return;
  }
  const ip = req.headers["cf-connecting-ip"] || "";
  const human = await verifyTurnstile(token, TURNSTILE_SECRET_KEY.value(), ip);
  if (!human) {
    res.status(403).json({ error: "captcha_failed" });
    return;
  }

  // Validate the fields.
  const book = trimStr(body.book);
  const page = trimStr(body.page);
  const quote = trimStr(body.quote);
  const description = trimStr(body.description);
  const email = trimStr(body.email);
  const name = trimStr(body.name);

  if (!book || !page || !quote || !description) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }
  if (book.length > ERRATA_MAX.book || page.length > ERRATA_MAX.page ||
      quote.length > ERRATA_MAX.quote || description.length > ERRATA_MAX.description ||
      email.length > ERRATA_MAX.email || name.length > ERRATA_MAX.name) {
    res.status(400).json({ error: "too_long" });
    return;
  }
  if (email && !EMAIL_RE.test(email)) {
    res.status(400).json({ error: "invalid_email" });
    return;
  }

  // Confirmed errata are readable by anyone (firestore.rules), so the public
  // `errata` record never holds the reader's email address. The address goes
  // into `errata_contacts/<same id>`, which no client can read; the
  // notification email to the author carries it. `credit_name` is the name the
  // reader chose to give for the thank-you list, so it may be public.
  try {
    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now();
    const ref = db.collection("errata").doc();
    const batch = db.batch();
    batch.set(ref, {
      book,
      page,
      quote,
      description,
      submitted_by: email ? "email on file" : "anonymous",
      credit_name: name,
      status: "pending",
      admin_note: "",
      created_at: now,
    });
    if (email) {
      batch.set(db.collection("errata_contacts").doc(ref.id), {
        email,
        name,
        created_at: now,
      });
    }
    await batch.commit();
    res.status(200).json({ ok: true });
  } catch (err) {
    logger.error(`errata_write_failed: ${err && err.message}`, { code: err && err.code });
    res.status(500).json({ error: "internal" });
  }
}

// --- ARC applications --------------------------------------------------------
// POST /api/arc (rewritten to `subscribe`; dispatched on body.kind === "arc").
// An advance-reader-copy application from /arc/. Order of checks: honeypot,
// Turnstile, validation, then the record goes to Firestore (`arc_applications`)
// and the reader is added to the MailerLite "ARC applicants" group with the
// answers as subscriber fields. Nothing is sent to the reader by this code:
// MailerLite's double opt-in confirms the address, and the copy itself goes
// out only after Paul moves the applicant to the "ARC readers" group, which
// triggers the delivery automation there.
//
// Environment (functions/.env):
//   MAILERLITE_GROUP_ARC  - group ID for "ARC applicants"
//   ARC_NOTIFY_TO         - where onArcApplicationCreated mails the application
//                           (default: ERRATA_NOTIFY_TO, then author@pauldejong.com)
// MailerLite custom fields the answers are written to (create them once in
// MailerLite, Subscribers > Fields; type text): arc_background, arc_platforms,
// arc_format, arc_why. If a field does not exist yet, the subscriber is still
// created, without the fields, and the answers stay in Firestore.

const ARC_BACKGROUNDS = new Set(["student", "engineer", "educator", "reviewer", "reader", "general"]);
const ARC_PLATFORMS = new Set(["goodreads", "amazon", "blog", "video", "academic", "none"]);
const ARC_FORMATS = new Set(["pdf", "epub", "either"]);
// The groups the site's notify form joins (static/js/main.js). An applicant
// joins them only by ticking the newsletter box on the form.
const ARC_NEWSLETTER_GROUPS = ["vol1", "progress"];
const ARC_LIST_KEYS = new Set(["vol1", "progress", "blog"]);
const ARC_MAX = { name: 100, email: 254, why: 1000, link: 300 };

async function handleArcSubmit(req, res) {
  const body = req.body || {};

  if (typeof body.website === "string" && body.website.trim() !== "") {
    res.status(200).json({ ok: true });
    return;
  }

  const token = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
  if (!token) {
    res.status(400).json({ error: "captcha_missing" });
    return;
  }
  const ip = req.headers["cf-connecting-ip"] || "";
  const human = await verifyTurnstile(token, TURNSTILE_SECRET_KEY.value(), ip);
  if (!human) {
    res.status(403).json({ error: "captcha_failed" });
    return;
  }

  const email = trimStr(body.email).toLowerCase();
  const name = trimStr(body.name);
  const background = trimStr(body.background);
  const format = trimStr(body.format) || "either";
  const why = trimStr(body.why);
  // The other lists the reader ticked on the form (Book releases, Monthly news,
  // Blog). An older page still sends `newsletter: true`, which meant the first two.
  const lists = Array.isArray(body.lists)
    ? body.lists.filter((k) => typeof k === "string" && ARC_LIST_KEYS.has(k))
    : (body.newsletter === true ? ARC_NEWSLETTER_GROUPS : []);
  const newsletter = lists.length > 0;
  // The link is optional and never blocks an application. Something that looks
  // like a web address gets https:// in front. Anything else a reader types
  // there ("none", "Facebook", a handle) is kept as typed.
  let link = trimStr(body.link);
  if (link && !/^https?:\/\//i.test(link) && /^[^\s/]+\.[^\s]+$/.test(link)) link = "https://" + link;
  const platforms = Array.isArray(body.platforms)
    ? body.platforms.filter((p) => typeof p === "string" && ARC_PLATFORMS.has(p))
    : [];

  if (!EMAIL_RE.test(email) || email.length > ARC_MAX.email) {
    res.status(400).json({ error: "invalid_email" });
    return;
  }
  if (!name || !ARC_BACKGROUNDS.has(background) || !ARC_FORMATS.has(format)) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }
  if (name.length > ARC_MAX.name || why.length > ARC_MAX.why || link.length > ARC_MAX.link) {
    res.status(400).json({ error: "too_long" });
    return;
  }

  // 1. The record of the application, whatever MailerLite does next.
  let docId = "";
  try {
    const ref = await admin.firestore().collection("arc_applications").add({
      email,
      name,
      background,
      platforms,
      format,
      why,
      link,
      newsletter,
      lists,
      status: "applied",
      created_at: admin.firestore.Timestamp.now(),
    });
    docId = ref.id;
  } catch (err) {
    logger.error(`arc_write_failed: ${err && err.message}`, { code: err && err.code });
    res.status(500).json({ error: "internal" });
    return;
  }

  // 2. The MailerLite subscriber, in the applicants group, with the answers.
  // The applicants group only, unless the reader ticked the newsletter box.
  const groupIds = resolveGroupIds(["arc", ...lists]);
  if (groupIds.length === 0) {
    logger.warn("arc_group_not_configured", { docId });
    res.status(200).json({ ok: true });
    return;
  }
  const fields = {
    name,
    arc_background: background,
    arc_platforms: platforms.join(", "),
    arc_format: format,
    arc_why: why.slice(0, 500),
  };
  const known = await signupExisting(email, groupIds, fields, true);
  const ok = known === "added" ? true : known === "failed" ? false
    : (await mailerliteUpsert(email, groupIds, fields)
      || await mailerliteUpsert(email, groupIds, { name }));
  if (!ok) {
    logger.error("arc_mailerlite_failed", { docId });
  }
  res.status(200).json({ ok: true });
}

// A sign-up from an address MailerLite already knows.
//   active        The ticked lists are added and nothing else changes. The
//                 usual upsert sends status "unconfirmed", which could switch
//                 off email to a confirmed reader until they confirm again.
//                 The reader gets a short note instead, with their link.
//   unsubscribed  Lists from before that are not ticked now are removed, so
//                 the reader comes back to the lists they chose this time.
// Returns "added" or "failed" for an active address (the caller is done), or
// "new" when the caller should go on to the usual upsert. A failed lookup
// counts as "new", which is the behaviour before this function existed.
async function signupExisting(email, groupIds, fields, arc) {
  const sub = await mlSubscriber(email);
  if (!sub) return "new";
  const want = new Set(groupIds.map(String));
  if (sub.status === "unsubscribed") {
    for (const key of LIST_KEYS) {
      const gid = process.env[CHECKBOX_TO_GROUP_ENV[key]];
      if (gid && sub.groups.has(String(gid)) && !want.has(String(gid))) {
        await mlCall(`/subscribers/${sub.id}/groups/${gid}`, "DELETE");
      }
    }
    return "new";
  }
  if (sub.status !== "active") return "new";

  let ok = true;
  for (const gid of want) {
    if (sub.groups.has(gid)) continue;
    const r = await mlCall(`/subscribers/${sub.id}/groups/${gid}`, "POST");
    if (r.ok) sub.groups.add(gid); else ok = false;
  }
  if (!ok) {
    logger.error("signup_existing_failed", {});
    return "failed";
  }
  const t = LISTS_SIGNING_KEY.value() ? listsToken(email) : "";
  const extra = t ? { manage_token: t } : {};
  if (fields || t) {
    const r = await mlCall("/subscribers/" + sub.id, "PUT", { fields: Object.assign({}, fields || {}, extra) });
    // A custom field that does not exist makes MailerLite refuse them all.
    if (!r.ok && fields && t) await mlCall("/subscribers/" + sub.id, "PUT", { fields: extra });
  }
  const names = LIST_KEYS
    .filter((key) => {
      const gid = process.env[CHECKBOX_TO_GROUP_ENV[key]];
      return gid && sub.groups.has(String(gid));
    })
    .map((key) => LIST_NAMES[key]);
  const lines = [
    "You signed up at pauldejong.com with this address. You confirmed this address earlier, so there is no button to click this time.",
    "",
  ];
  if (arc) lines.push("Your application for an advance copy of Orbital Ring Engineering, Volume I is in. I read every application myself.", "");
  if (names.length) lines.push("Your lists now: " + names.join(", ") + ".", "");
  if (t) {
    lines.push(
      "To see or change your lists:",
      `https://pauldejong.com/lists/?e=${encodeURIComponent(email)}&t=${t}`,
      "",
      "If you did not sign up, someone typed your address into a form on my site. The link above lets you leave any list.",
      ""
    );
  }
  lines.push("Paul G. de Jong");
  await sendReaderMail(email, "Your email lists at pauldejong.com", lines);
  return "added";
}

async function mailerliteUpsert(email, groupIds, fields) {
  try {
    const upstream = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${MAILERLITE_API_KEY.value()}`,
      },
      body: JSON.stringify({ email, groups: groupIds, status: "unconfirmed", fields }),
    });
    if (!upstream.ok) {
      const text = await upstream.text();
      logger.warn("mailerlite_upsert_failed", { status: upstream.status, body: text.slice(0, 300) });
      return false;
    }
    await saveListsToken(email, upstream);
    return true;
  } catch (err) {
    logger.error("mailerlite_upsert_exception", { message: err && err.message });
    return false;
  }
}

async function verifyTurnstile(token, secret, ip) {
  try {
    const form = new URLSearchParams();
    form.append("secret", secret || "");
    form.append("response", token);
    if (ip) form.append("remoteip", ip);
    const resp = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: form }
    );
    const data = await resp.json();
    return !!data.success;
  } catch (err) {
    logger.error("turnstile_verify_exception", { message: err && err.message });
    return false;
  }
}

function trimStr(v) {
  return typeof v === "string" ? v.trim() : "";
}

// --- Manage email lists (/lists/) --------------------------------------------
// A reader manages their own lists on the site. Three requests, all sent to
// this function with a `kind`:
//   lists_request  {email, turnstileToken}  emails the reader a link to /lists/
//   lists_get      {email, t}               returns which lists the reader is on
//   lists_save     {email, t, lists, arc, unsubscribe}  changes them
// The link carries `t`, an HMAC of the address made with LISTS_SIGNING_KEY, so
// only someone who received the link can read or change that address's lists.
// The token does not expire: the same link works from the footer of any email.
//
// Env (functions/.env): MAILERLITE_GROUP_VOL1 / _PROGRESS / _BLOG are the three
// lists; MAILERLITE_GROUP_ARC is "ARC applicants"; MAILERLITE_GROUP_ARC_READERS
// (optional) is "ARC_readers", used only to tell a reader they are one.
// Secret: firebase functions:secrets:set LISTS_SIGNING_KEY  (any long random string)
const LIST_KEYS = ["vol1", "progress", "blog"];
const LIST_NAMES = { vol1: "Book releases", progress: "Monthly news", blog: "Blog" };

function listsToken(email) {
  return crypto.createHmac("sha256", LISTS_SIGNING_KEY.value() || "")
    .update("lists:" + email).digest("base64url");
}

function listsTokenOk(email, t) {
  if (!LISTS_SIGNING_KEY.value()) return false;
  const want = Buffer.from(listsToken(email));
  const got = Buffer.from(typeof t === "string" ? t : "");
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

// After a sign-up: put the reader's /lists/ token on their MailerLite record, in
// the custom field `manage_token`, so every email can link straight to their
// lists. Best effort: a missing field or a failed call never blocks a sign-up.
async function saveListsToken(email, upsertResponse) {
  try {
    if (!LISTS_SIGNING_KEY.value()) return;
    const json = await upsertResponse.json();
    const id = json && json.data && json.data.id;
    if (!id) return;
    await mlCall("/subscribers/" + id, "PUT", { fields: { manage_token: listsToken(email) } });
  } catch (err) {
    logger.warn("lists_token_not_saved", { message: err && err.message });
  }
}

async function mlCall(path, method, body) {
  try {
    const resp = await fetch("https://connect.mailerlite.com/api" + path, {
      method: method || "GET",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${MAILERLITE_API_KEY.value()}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let json = null;
    try { json = await resp.json(); } catch (_e) { json = null; }
    return { status: resp.status, ok: resp.ok, json };
  } catch (err) {
    logger.error("mailerlite_call_exception", { path: path.replace(/[^/]+@[^/]+/, "<email>"), message: err && err.message });
    return { status: 0, ok: false, json: null };
  }
}

// The subscriber record for an address, or null. `groups` is a Set of group IDs.
async function mlSubscriber(email) {
  const r = await mlCall("/subscribers/" + encodeURIComponent(email));
  if (!r.ok || !r.json || !r.json.data) return null;
  const d = r.json.data;
  return {
    id: String(d.id),
    status: d.status || "",
    groups: new Set((d.groups || []).map((g) => String(g.id))),
  };
}

function listsState(sub) {
  const lists = {};
  for (const key of LIST_KEYS) {
    const gid = process.env[CHECKBOX_TO_GROUP_ENV[key]];
    lists[key] = !!gid && sub.groups.has(String(gid));
  }
  const readers = process.env.MAILERLITE_GROUP_ARC_READERS;
  const applicants = process.env.MAILERLITE_GROUP_ARC;
  let arc = "none";
  if (readers && sub.groups.has(String(readers))) arc = "reader";
  else if (applicants && sub.groups.has(String(applicants))) arc = "applied";
  return { status: sub.status, lists, arc };
}

async function sendListsLink(email, link) {
  return sendReaderMail(email, "Your email lists at pauldejong.com", [
    "You asked for the link to your email lists at pauldejong.com.",
    "",
    link,
    "",
    "The page shows which of my lists you are on. You can join or leave any of them there, or unsubscribe from everything.",
    "",
    "If you did not ask for this, ignore this email. Nothing has changed.",
    "",
    "Paul G. de Jong",
  ]);
}

// A plain-text email to a reader, sent through Gmail in Paul's name.
async function sendReaderMail(email, subject, lines) {
  const appPassword = (GMAIL_APP_PASSWORD.value() || "").replace(/\s+/g, "");
  const gmailUser = process.env.GMAIL_USER || "";
  if (!appPassword || !gmailUser) {
    logger.warn("gmail_not_configured", { msg: "skipping reader email" });
    return false;
  }
  const text = lines.join("\n");
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com", port: 465, secure: true,
      auth: { user: gmailUser, pass: appPassword },
    });
    // The page tells the reader to look for an email from "Paul G. de Jong",
    // the same name MailerLite emails carry, so this one uses it too.
    const fromAddr = ((process.env.MAIL_FROM || "").match(/<([^>]+)>/) || [])[1] || gmailUser;
    await transporter.sendMail({
      from: `"Paul G. de Jong" <${fromAddr}>`,
      to: email,
      subject,
      text,
    });
    return true;
  } catch (err) {
    logger.error("gmail_send_failed", { message: err && err.message });
    return false;
  }
}

async function handleLists(req, res) {
  const body = req.body || {};
  const email = trimStr(body.email).toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    res.status(400).json({ error: "invalid_email" });
    return;
  }

  if (body.kind === "lists_request") {
    if (typeof body.website === "string" && body.website.trim() !== "") {
      res.status(200).json({ ok: true });
      return;
    }
    const token = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
    if (!token) {
      res.status(400).json({ error: "captcha_missing" });
      return;
    }
    const human = await verifyTurnstile(token, TURNSTILE_SECRET_KEY.value(), req.headers["cf-connecting-ip"] || "");
    if (!human) {
      res.status(403).json({ error: "captcha_failed" });
      return;
    }
    // The answer is the same whether or not the address is on a list, so the
    // form cannot be used to find out who subscribes. Mail goes only to
    // addresses that are already in MailerLite.
    const sub = await mlSubscriber(email);
    if (sub && LISTS_SIGNING_KEY.value()) {
      const t = listsToken(email);
      const link = `https://pauldejong.com/lists/?e=${encodeURIComponent(email)}&t=${t}`;
      const sent = await sendListsLink(email, link);
      // Keep the token on the subscriber so MailerLite emails can carry the
      // same link ({$manage_token}). Ignored if the field does not exist.
      await mlCall("/subscribers/" + sub.id, "PUT", { fields: { manage_token: t } });
      logger.info("lists_link", { sent });
    }
    res.status(200).json({ ok: true });
    return;
  }

  if (body.kind !== "lists_get" && body.kind !== "lists_save") {
    res.status(400).json({ error: "unknown_kind" });
    return;
  }
  if (!listsTokenOk(email, body.t)) {
    res.status(403).json({ error: "bad_link" });
    return;
  }
  const sub = await mlSubscriber(email);
  if (!sub) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  const state = listsState(sub);

  if (body.kind === "lists_get") {
    res.status(200).json({ ok: true, ...state });
    return;
  }

  // lists_save
  if (body.unsubscribe === true) {
    // Leave the three lists as well as switching email off. MailerLite keeps
    // the groups of an unsubscribed address, so without this a reader who
    // signs up again later would get every old list back, ticked or not.
    for (const key of LIST_KEYS) {
      const gid = process.env[CHECKBOX_TO_GROUP_ENV[key]];
      if (gid && state.lists[key]) await mlCall(`/subscribers/${sub.id}/groups/${gid}`, "DELETE");
    }
    const r = await mlCall("/subscribers/" + sub.id, "PUT", { status: "unsubscribed" });
    if (!r.ok) {
      logger.error("lists_unsubscribe_failed", { status: r.status });
      res.status(502).json({ error: "upstream" });
      return;
    }
    // "Everything" includes an open application for an advance copy. An
    // unsubscribed address cannot be sent the book, so the application is
    // withdrawn. Best effort: the unsubscribe itself has already succeeded.
    const applicantsGroup = process.env.MAILERLITE_GROUP_ARC;
    if (applicantsGroup && state.arc === "applied") {
      const d = await mlCall(`/subscribers/${sub.id}/groups/${applicantsGroup}`, "DELETE");
      if (d.ok) state.arc = "none"; else logger.warn("lists_unsubscribe_arc_left", { status: d.status });
    }
    res.status(200).json({ ok: true, status: "unsubscribed", lists: { vol1: false, progress: false, blog: false }, arc: state.arc });
    return;
  }

  const wanted = new Set(Array.isArray(body.lists) ? body.lists.filter((k) => LIST_KEYS.includes(k)) : []);
  let failed = false;
  for (const key of LIST_KEYS) {
    const gid = process.env[CHECKBOX_TO_GROUP_ENV[key]];
    if (!gid) continue;
    const want = wanted.has(key);
    if (want === state.lists[key]) continue;
    const r = await mlCall(`/subscribers/${sub.id}/groups/${gid}`, want ? "POST" : "DELETE");
    if (r.ok) state.lists[key] = want; else failed = true;
  }
  // Advance copies: ticking the box applies (the reader joins "ARC applicants"
  // and Paul approves by hand); unticking withdraws an application. A reader
  // who already has the copy is not changed here.
  const applicants = process.env.MAILERLITE_GROUP_ARC;
  if (applicants && typeof body.arc === "boolean") {
    if (body.arc && state.arc === "none") {
      const r = await mlCall(`/subscribers/${sub.id}/groups/${applicants}`, "POST");
      if (r.ok) state.arc = "applied"; else failed = true;
    } else if (!body.arc && state.arc === "applied") {
      const r = await mlCall(`/subscribers/${sub.id}/groups/${applicants}`, "DELETE");
      if (r.ok) state.arc = "none"; else failed = true;
    }
  }
  if (failed) {
    logger.error("lists_save_partial", {});
    res.status(502).json({ error: "upstream", ...state });
    return;
  }
  res.status(200).json({ ok: true, ...state });
}

// --- Errata notification ----------------------------------------------------
// When a reader submits an erratum (a new doc in the `errata` collection),
// email the author so it can be reviewed in the admin dashboard.
//
// Sent through the author's Google Workspace over Gmail SMTP, so no extra
// email service is needed. One-time setup:
//   1. On the Google account named in GMAIL_USER, turn on 2-Step Verification,
//      then create an App Password (Google Account > Security > App passwords).
//   2. firebase functions:secrets:set GMAIL_APP_PASSWORD   (paste the 16-char
//      app password; the spaces Google shows are stripped automatically)
//   3. firebase deploy --only functions:onErrataCreated
//
// Environment parameters (see functions/.env.example):
//   GMAIL_USER           - Workspace account that sends and authenticates;
//                          must match the account the App Password belongs to.
//   MAIL_FROM            - From header (default: GMAIL_USER)
//   ERRATA_NOTIFY_TO     - destination address (default author@pauldejong.com)
//   ADMIN_DASHBOARD_URL  - admin link included in the email body


exports.onErrataCreated = onDocumentCreated(
  {
    document: "errata/{errataId}",
    region: "us-central1",
    secrets: [GMAIL_APP_PASSWORD],
    maxInstances: 5,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const d = snap.data() || {};

    // App passwords are displayed with spaces ("abcd efgh ijkl mnop");
    // Gmail accepts them without, so strip whitespace.
    const appPassword = (GMAIL_APP_PASSWORD.value() || "").replace(/\s+/g, "");
    const gmailUser = process.env.GMAIL_USER || "";
    if (!appPassword || !gmailUser) {
      // Not configured yet: skip quietly rather than failing (and retrying).
      logger.warn("gmail_not_configured", {
        msg: "GMAIL_APP_PASSWORD or GMAIL_USER not set; skipping errata email",
      });
      return;
    }

    const to = process.env.ERRATA_NOTIFY_TO || "author@pauldejong.com";
    const from = process.env.MAIL_FROM || gmailUser;
    const dashUrl = process.env.ADMIN_DASHBOARD_URL || "https://pauldejong.com/errata/admin/";

    const book = d.book || "unknown";
    const page = d.page || "?";
    const subject = `New errata: ${book} (${page})`;

    // The reader's email address is kept out of the public record; see
    // handleErrataSubmit. Records written before that change carry it in
    // `submitted_by`.
    let submitter = d.submitted_by || "anonymous";
    try {
      const contact = await admin.firestore().collection("errata_contacts").doc(event.params.errataId).get();
      if (contact.exists && contact.data().email) submitter = contact.data().email;
    } catch (err) {
      logger.warn("errata_contact_read_failed", { message: err && err.message });
    }

    const text = [
      "A new erratum was submitted on pauldejong.com.",
      "",
      `Book:         ${book}`,
      `ISBN:         ${d.isbn || "n/a"}`,
      `Chapter/Sec.: ${page}`,
      `Submitted by: ${submitter}`,
      `Name:         ${d.credit_name || "(none given)"}`,
      `Status:       ${d.status || "pending"}`,
      "",
      "Quote:",
      d.quote || "(none)",
      "",
      "Description:",
      d.description || "(none)",
      "",
      `Review and approve it here: ${dashUrl}`,
      `Document ID: ${event.params.errataId}`,
    ].join("\n");

    try {
      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: gmailUser, pass: appPassword },
      });

      await transporter.sendMail({ from, to, subject, text });
      logger.info("errata_email_sent", { errataId: event.params.errataId, book });
    } catch (err) {
      logger.error("gmail_send_failed", { message: err && err.message });
    }
  }
);

// --- ARC application notification -------------------------------------------
// A new application in `arc_applications` is mailed to the author, the same
// way errata are. The reader is not emailed here; MailerLite handles that.
exports.onArcApplicationCreated = onDocumentCreated(
  {
    document: "arc_applications/{applicationId}",
    region: "us-central1",
    secrets: [GMAIL_APP_PASSWORD],
    maxInstances: 5,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const d = snap.data() || {};

    const appPassword = (GMAIL_APP_PASSWORD.value() || "").replace(/\s+/g, "");
    const gmailUser = process.env.GMAIL_USER || "";
    if (!appPassword || !gmailUser) {
      logger.warn("gmail_not_configured", { msg: "skipping ARC application email" });
      return;
    }

    const to = process.env.ARC_NOTIFY_TO || process.env.ERRATA_NOTIFY_TO || "author@pauldejong.com";
    const from = process.env.MAIL_FROM || gmailUser;
    const subject = `ARC application: ${d.name || "unknown"} (${d.background || "?"})`;
    const text = [
      "A new advance reader copy application came in on pauldejong.com/arc.",
      "",
      `Name:        ${d.name || ""}`,
      `Email:       ${d.email || ""}`,
      `Background:  ${d.background || ""}`,
      `Might post:  ${(d.platforms || []).join(", ") || "(none given)"}`,
      `Format:      ${d.format || ""}`,
      `Link:        ${d.link || "(none)"}`,
      `Other lists: ${Array.isArray(d.lists) && d.lists.length ? d.lists.join(", ") : (d.newsletter ? "vol1, progress" : "none")}`,
      "",
      "What interests them about this book:",
      d.why || "(blank)",
      "",
      "To send a copy: in MailerLite, move the subscriber from 'ARC applicants' to 'ARC readers';",
      "the delivery automation on that group sends the BookFunnel link.",
      `Firestore document: arc_applications/${event.params.applicationId}`,
    ].join("\n");

    try {
      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: gmailUser, pass: appPassword },
      });
      await transporter.sendMail({ from, to, subject, text });
      logger.info("arc_email_sent", { applicationId: event.params.applicationId });
    } catch (err) {
      logger.error("gmail_send_failed", { message: err && err.message });
    }
  }
);
