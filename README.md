# Conlons Academy website + live admissions dashboard

A static website (no build step) connected to the Firebase project **conlons-academy**.
It works on GitHub Pages, Firebase Hosting, or any static host (HTTPS required).

## What is in this version
- **Updated content from the latest prototype:** partner pathways (FCE Akoka active; Nigerian, Ghanaian and UK partner universities pre-registration), a certificate shown per partner, a 2-minute diploma showcase with market-gap slides and an optional anthem, "market gap / how it bridges it" for every diploma, the new application form, the two-meeting campus handbook, and a downloadable prospectus & handbook.
- **Document upload** in the application and on `documents.html` (files go to Firebase Storage).
- **Admin dashboard** at `/admin/index.html` (sign-in and dashboard are one page): Applications, Enquiries, Partnerships, Fee requests, Documents, **Messages**, Curriculum, Settings.
- **Messages centre:** every submission gets an automatic reply draft (application received, enquiry received, partnership received, thanks for requesting fee details, documents received). Staff can also send: request documents (upload link), under review, accepted, waitlisted, rejected, tuition & payment details, reminders, and any custom message to anyone, by **email (Gmail / mail app)** or **WhatsApp**. Templates, signature, fee text and payment details are editable. Everything sent is recorded in *Messages → History*.
- Fonts: **Source Serif 4** (headings) and **Source Sans 3** (text), a formal academic pairing.

## One-time Firebase setup (about 10 minutes), required
In the Firebase console (https://console.firebase.google.com → project **conlons-academy**):

1. **Authentication → Sign-in method → Email/Password → Enable.** Then **Users → Add user**: `conlonsacademy@gmail.com` + a strong password. Under *Settings → User actions* untick *Enable create (sign-up)*.
2. **Authentication → Settings → Authorized domains → Add domain** for every address the site is served from, for example your GitHub Pages address `yayungwisdom-create.github.io` and your own domain `conlonsacademy.com` / `www.conlonsacademy.com`. *Sign-in will not work on a domain that is not listed.*
3. **Realtime Database → Rules:** replace everything with the contents of **`database.rules.json`** and click **Publish**. (Create the database first if none exists.) **Republish whenever you receive a new version of this file.** This version adds rules for documents, messages, templates and settings.
4. **Storage → Get started**, then **Rules:** replace everything with the contents of **`storage.rules`** and **Publish**. Storage lets applicants upload documents. *Google may require the pay-as-you-go (Blaze) plan to create a Storage bucket; the free allowance normally covers a school of this size.* If Storage is not set up, applications still work: applicants are told to email their documents instead.
5. *(Recommended)* Google Cloud console → APIs & Services → Credentials → Browser key → **HTTP referrers**: add your site addresses.

## Using the dashboard
- **Sign in:** open `/admin/index.html` or use the **Staff login** button at the bottom of every page.
- **Messages → Outbox:** every new submission appears with a drafted reply. Click **WhatsApp** or **Email** to open the message, already written, in WhatsApp / Gmail; press Send there. **Review & edit** opens the full composer; **Skip** marks it as handled.
- **In any record** (application, enquiry, …): change the status (for example *Accepted*) and the matching template is suggested automatically; edit, format (bold / italic / lists), preview and send. Use **Insert detail…** to add the applicant's name, diploma, reference, upload link, fee text and more.
- **Messages → New message:** write to anyone (applicant, partner, parent) from any template.
- **Messages → Templates:** edit the wording of any template, restore the original, or create new ones.
- **Messages → Sender details:** set your signature, **fee information**, **payment instructions** and fee-schedule link. These are merged into the accepted / fees / fee-request messages. *Fill these in before sending offers.*
- **Curriculum:** click *Import the 14 built-in diplomas* once, then add, edit (including the market-gap text, photo and weekly modules) or delete courses. The site updates immediately.

### About "automated" messages
A website cannot send email or WhatsApp on its own without a paid messaging service and server. This dashboard therefore **drafts every reply automatically and opens it ready to send with one click** from your own Gmail / WhatsApp, and logs it. In addition, if `autoReply` is true in `js/firebase-config.js`, the FormSubmit email service is asked to send applicants an automatic acknowledgement email. That service is third-party and I could not test it from here, so submit a test application with your own email to confirm it works. Fully hands-off sending (for example through the WhatsApp Business API) would need a backend plan.

## E-mail copy of submissions
Each submission is also e-mailed to `conlonsacademy@gmail.com` via FormSubmit. The first one sends an activation e-mail: click *Activate* once. Turn off with `notifyEmail: ""` in `js/firebase-config.js`.

## Updating the site on GitHub
Copy the contents of this folder into your repository (keep your `.git` and `.github` folders), commit and push. The workflow in `.github/workflows/static.yml` publishes it. `_headers`, `.htaccess` and `firebase.json` are only used by other hosts; GitHub Pages ignores them, and each page carries its own security policy.

## Files
| Path | Purpose |
|---|---|
| `index.html`, `programmes.html`, `handbook.html`, `partnerships.html`, `about.html`, `apply.html`, `documents.html`, `contact.html`, `privacy.html`, `404.html` | Public pages |
| `css/style.css` | All public styles |
| `js/main.js` | Header, image fallbacks, hero slideshow, reveal, mobile menu |
| `js/partners.js`, `js/partners-data.js` | Partner pathways and certificates |
| `js/catalogue.js`, `js/programmes-data.js` | Diploma filters, course pop-up, live catalogue from Firebase |
| `js/showcase.js` | 2-minute showcase and anthem |
| `js/prospectus.js` | Prospectus & handbook download |
| `js/forms.js` | Forms and document uploads |
| `js/firebase-config.js`, `js/pdf.js` | Settings; PDF copy of an application |
| `admin/index.html`, `admin/admin.js`, `admin/admin.css` | Sign-in, dashboard, curriculum manager |
| `admin/templates.js`, `admin/messages.js` | Message templates and the message centre |
| `database.rules.json`, `storage.rules`, `firebase.json`, `.firebaserc` | Firebase rules and hosting |
| `assets/img/` | Crest, founder photo, favicons, course cover art |

## Security notes
- The public can only *create* records and upload files in the exact format the forms send; they cannot read, edit or delete anything. Only authorised admin emails can read inboxes, files and messages or change the curriculum (the curriculum itself is public website content).
- Forms have a honeypot, a minimum-time check and a client-side rate limit; add Firebase App Check later for stronger anti-spam.
- Everything submitted is escaped before it is shown in the dashboard; CSV exports neutralise spreadsheet formulas.
- To add another admin: create the user in Authentication, then add the email to `adminEmails` in `js/firebase-config.js` and to both rule files, and republish them.

## Photos
Course and page photos load from Unsplash. If a course photo cannot load, a backup education photo is tried, then the course's faculty cover art is shown, so a course card is never blank.
