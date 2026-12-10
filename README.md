# SONA Wealth fact find

The client fact find Sam sends after the Hello pack. Live at **https://sona.nz/factfind**. A static site with no build step, in `public/factfind/`: `index.html`, `style.css`, `form.js` (the questions) and `app.js` (rendering, logic, validation, submit). It is served by the Cloudflare Worker `sona-factfind` (`wrangler.jsonc`), deployed by Cloudflare Workers Builds. It mirrors the Tally form `jeyRJJ`.

## Workflow

- Make changes on the `staging` branch. Sam reviews them there.
- Pushes to `staging` build a preview version in Cloudflare (Workers & Pages > sona-factfind > Deployments).
- Merge into `master` only when Sam approves. That deploys to sona.nz/factfind.
- Local preview: `npm install`, then `npm run dev` and open http://localhost:8787/factfind/.

## Edit questions

Edit `public/factfind/form.js`. Each page has fields, and each field has:

- `id`
- `label`
- `type`: text, email, tel, date, money, number, textarea, radio, checkbox, consent or note
- optional `required`, `hint` and `placeholder`
- an optional `show(answers)` function for conditional logic

## Conditional logic

- **Partner questions** (page 1, plus partner work, income and KiwiSaver): shown when the client is de facto or married and the partner is part of the plan.
- **Their ages**: shown when the client has one or more dependants.
- **Employer, role and salary**: shown for salaried employees, self-employed people and contractors.
- **Business name and taxable income**: shown only for self-employed people and contractors.
- **Monthly spending fields**: shown when the client chooses "I'll fill it in now". A running monthly total sits at the bottom.
- **Home value and ownership**: shown when the client owns their home.
- **Purchase questions** (price range, deposit, where, when): shown when the client ticks buying a first home or an investment property.
- **Latch Finance lending consent**: shown and required when the client ticks a first home, an investment property or refinancing.

## Submissions

Submissions go to the Google Apps Script web app in `apps-script/Code.gs` (project "SONA fact find receiver", run as sam@sona.nz). It adds a row to the Google Sheet "SONA fact find responses" and emails sam@sona.nz, with Reply-To set to the client. Put its `/exec` URL in `submitEndpoint` in `public/factfind/index.html`. A hidden spam-trap field drops bot submissions.

While `submitEndpoint` is empty, the form runs in preview mode. Nothing is sent, the payload is logged to the console, and the thank-you page says so.

Answers are kept in the browser (localStorage) until the form is sent, so a client can close the tab and come back.

## Images and fonts

The images in `assets/` are copied from the Kahu site. The Poppins fonts in `assets/fonts/` are the same weights as the PDF templates, self-hosted, so the form makes no call to Google Fonts.
