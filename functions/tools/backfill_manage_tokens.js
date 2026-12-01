// One-off: give every existing MailerLite subscriber their /lists/ token, in the
// custom field `manage_token`, so the "Manage email lists" link in an email
// opens their lists directly. New sign-ups get the token from the function.
//
// Before running: create the text field `manage_token` in MailerLite
// (Subscribers, Fields). Then, from the functions folder:
//
//   MAILERLITE_API_KEY=... LISTS_SIGNING_KEY=... node tools/backfill_manage_tokens.js
//
// Both values are Firebase secrets: `firebase functions:secrets:access NAME`.
// Add --dry to list what would change without writing. Safe to run again.
const crypto = require("crypto");

const API = "https://connect.mailerlite.com/api";
const KEY = process.env.MAILERLITE_API_KEY || "";
const SIGN = process.env.LISTS_SIGNING_KEY || "";
const DRY = process.argv.includes("--dry");

if (!KEY || !SIGN) {
  console.error("Set MAILERLITE_API_KEY and LISTS_SIGNING_KEY.");
  process.exit(1);
}

const token = (email) => crypto.createHmac("sha256", SIGN).update("lists:" + email.toLowerCase()).digest("base64url");
const headers = { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${KEY}` };

(async () => {
  let url = `${API}/subscribers?limit=100`;
  let seen = 0, written = 0, failed = 0;
  while (url) {
    const resp = await fetch(url, { headers });
    if (!resp.ok) { console.error("List failed:", resp.status, await resp.text()); process.exit(1); }
    const page = await resp.json();
    for (const s of page.data || []) {
      seen++;
      const want = token(s.email);
      if (s.fields && s.fields.manage_token === want) continue;
      if (DRY) { console.log("would set", s.email); written++; continue; }
      const put = await fetch(`${API}/subscribers/${s.id}`, { method: "PUT", headers, body: JSON.stringify({ fields: { manage_token: want } }) });
      if (put.ok) written++; else { failed++; console.error("failed", s.email, put.status); }
    }
    url = (page.links && page.links.next) || null;
  }
  console.log(`${seen} subscribers seen, ${written} ${DRY ? "to set" : "set"}, ${failed} failed.`);
})();
