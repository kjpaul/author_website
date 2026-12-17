# A4: Scam Reports for the "George Witte" Impersonation Email

Prepared 2026-09-29 for Paul G. de Jong to send. Nothing has been sent. Attach the original `.eml` file to every report; it carries the full headers, which are the evidence.

Do not reply to the scammer. A reply confirms the address is live and moves you to the "engaged" list.

---

## What the headers show (plain-language summary you can paste anywhere)

- The email claims to be from George Witte, SVP and Editor-in-Chief, St. Martin's Publishing Group. The real St. Martin's domain is `stmartins.com`. This email came from `strmartins.com`, a lookalike with an extra "r". Writer Beware lists George Witte as a name used in this impersonation scheme.
- Received Mon 28 Sep 2026, 18:36 PDT (Tue 29 Sep 2026 01:36:52 UTC).
- Sent to two addresses at once: `paul@pauldejong.com` and `riderpaul@gmail.com`, both harvested from published contact details.
- `strmartins.com` was deliberately configured with SPF, DKIM (selector `mail1`), and a DMARC policy of `p=REJECT`. All three passed at Gmail. The scammer registered the lookalike domain and set up full mail authentication, which is why it did not land in spam.
- Sending infrastructure: Open-Xchange webmail at `webmail.go54mail.com` (X-Mailer: Open-Xchange Mailer v8.52.282), relayed through `mx-out.go54.xion.oxcs.net` and `vsmx001.go54.xion.oxcs.net` (185.74.65.168). go54 is a shared hosting and email provider; the mailbox was created on their service.
- Originating client IP (the computer that logged into the webmail): `135.129.124.179`, port 48894.
- Message-ID: `<226170687.928005.1790645812386@webmail.go54mail.com>`.
- Pattern: praise for the book, a question about literary representation, and an offer to "explain the appropriate process." This is the opening move of the fake-editor to fake-agent to paid-services chain documented by Writer Beware. No money was requested in this first message and no money was lost.

---

## Report 1: FBI Internet Crime Complaint Center (IC3)

Submit at https://www.ic3.gov/ (choose "File a Complaint"). The form asks for your own name, address, phone, and email; fill those in yourself. Below is text for the free-text fields. IC3 limits the description length, so the description is kept short and the header details go in the "additional information" field.

**Incident type:** Impersonation / Phishing / Advance-fee fraud attempt (business impersonation)

**Description of incident:**

> On 28 September 2026 at 18:36 PDT I received an unsolicited email impersonating George Witte, SVP and Editor-in-Chief of St. Martin's Publishing Group (Macmillan Publishers). The email was sent from george.witte@strmartins.com. The legitimate St. Martin's domain is stmartins.com; strmartins.com is a lookalike domain registered to impersonate the publisher. The message praised my published book, Orbital Ring Engineering, asked whether I am represented by a literary agent, and offered to "explain the appropriate process" if I am not. This matches the publisher-impersonation scheme documented by Writer Beware (SFWA), in which a fake editor refers the author to a fake literary agent who then charges for editing and marketing services. George Witte is on Writer Beware's list of impersonated editors. I did not reply and lost no money. I am reporting because the scammer registered a lookalike domain with full SPF/DKIM/DMARC mail authentication, which allows the emails to bypass spam filtering, and is targeting authors at scale using contact details published in books.

**Subject (suspect) information:**

- Name used: George Witte (impersonated; the real person is not involved)
- Email: george.witte@strmartins.com
- Domain: strmartins.com (lookalike of stmartins.com)
- Business impersonated: St. Martin's Publishing Group / Macmillan Publishers
- IP address: 135.129.124.179 (originating client), 185.74.65.168 (sending mail server, vsmx001.go54.xion.oxcs.net)
- Other: webmail provider go54mail.com (Open-Xchange App Suite)

**Financial transaction:** None. No money requested or sent.

**Additional information:**

> Full original email with headers attached (.eml). Key headers: Return-Path <george.witte@strmartins.com>; Message-ID <226170687.928005.1790645812386@webmail.go54mail.com>; Date Tue, 29 Sep 2026 01:36:52 +0000; Received from vsmx001.go54.xion.oxcs.net [185.74.65.168] by mx.google.com; Received from submission-proxy (135.129.124.179) by mx-out.go54.xion.oxcs.net with ESMTPA; X-Originating-IP 135.129.124.179; X-Mailer Open-Xchange Mailer v8.52.282; DKIM d=strmartins.com s=mail1 pass; SPF pass; DMARC pass p=REJECT. The same message was sent to two of my addresses simultaneously (paul@pauldejong.com and riderpaul@gmail.com). Reference: Writer Beware impersonation list, https://writerbeware.blog/2024/03/15/the-impersonation-list/ and https://writerbeware.blog/2026/03/27/watch-out-for-this-scam-impersonating-editors-at-major-publishing-houses/

---

## Report 2: Writer Beware (SFWA)

Send to **beware@sfwa.org**. Attach the `.eml`. Writer Beware adds confirmed impersonations to their public list, which helps other authors search the name and domain.

**Subject:** Impersonation of George Witte (St. Martin's) from lookalike domain strmartins.com

> Hello,
>
> I am reporting another instance of the editor-impersonation scam for your impersonation list. On 28 September 2026 I received an email claiming to be from George Witte, SVP and Editor-in-Chief of St. Martin's Publishing Group. It was sent from george.witte@strmartins.com, a lookalike of the real stmartins.com domain with an extra "r".
>
> The text follows the template you have described: praise for my book (Orbital Ring Engineering), a question about whether I have a literary agent, and an offer to "explain the appropriate process" if I do not. No payment was requested in this first message. I did not reply.
>
> Details that may be useful for your records:
>
> - Sender: george.witte@strmartins.com
> - Domain: strmartins.com, set up with working SPF, DKIM (selector mail1), and DMARC p=REJECT, so it passes authentication at Gmail
> - Sent through go54 webmail (webmail.go54mail.com, Open-Xchange App Suite), relay vsmx001.go54.xion.oxcs.net [185.74.65.168]
> - Originating IP: 135.129.124.179
> - Sent simultaneously to two of my addresses, both taken from published contact details
> - Subject line: "Editorial Interest in Orbital Ring Engineering"
>
> The full original message with headers is attached as an .eml file. Please feel free to quote it.
>
> Thank you for the work you do.
>
> Paul G. de Jong
> Author, Orbital Ring Engineering
> pauldejong.com

---

## Report 3: Macmillan Publishers

Macmillan's fraud page is https://us.macmillan.com/publishing-fraud-alert/. It says: "If you have any concerns about the legitimacy of an email appearing to be from a Macmillan employee or claiming a connection to Macmillan, please email" followed by an address that the page hides from scrapers. Open the page and click the email link in that bullet; it will open your mail client with the correct address. Attach the `.eml`.

**Subject:** Impersonation of George Witte (St. Martin's Press) via lookalike domain strmartins.com

> Hello,
>
> I am an author reporting an email that impersonates George Witte, SVP and Editor-in-Chief of St. Martin's Publishing Group. It was sent on 28 September 2026 from george.witte@strmartins.com. The domain strmartins.com is a lookalike of stmartins.com and is not yours. It has been configured with SPF, DKIM, and DMARC so that the messages pass authentication.
>
> The email praises my book and asks whether I am represented by a literary agent, offering to "explain the appropriate process" if not. This matches the known scheme in which a fake editor refers the author to a fake agent who sells paid services. I did not reply and have lost nothing. I am reporting it so that you can pursue the domain and add it to your list of fraudulent domains.
>
> Technical details: sent through go54 webmail (Open-Xchange, webmail.go54mail.com), relay 185.74.65.168, originating IP 135.129.124.179. The original message with full headers is attached.
>
> Paul G. de Jong
> pauldejong.com

---

## Optional: abuse report to the hosting provider

The mailbox lives on go54's Open-Xchange service. Hosting providers usually close scam mailboxes when sent the headers. Look for an abuse contact on go54.com (typically abuse@ their domain) and send the same short text as the Macmillan report with the `.eml` attached. Low effort, and it can shut the mailbox before the next batch goes out. I have not verified go54's current abuse address, so check their site.

## Optional: domain registrar

A WHOIS lookup on strmartins.com (for example at https://lookup.icann.org/) will show the registrar. Registrars accept abuse reports for domains registered to impersonate a business. This takes more effort and is the least likely to produce a fast result; do it if you have ten spare minutes.

---

## Sources

- Writer Beware impersonation list: https://writerbeware.blog/2024/03/15/the-impersonation-list/
- Writer Beware, "Watch out for this scam impersonating editors at major publishing houses" (27 Mar 2026): https://writerbeware.blog/2026/03/27/watch-out-for-this-scam-impersonating-editors-at-major-publishing-houses/
- Macmillan Publishing Fraud Alert: https://us.macmillan.com/publishing-fraud-alert/
- FBI IC3: https://www.ic3.gov/
