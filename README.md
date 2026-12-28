# Elite Parking Solutions website

A copy of eliteparkingsolutions.com that runs without WordPress.

- `source/`: the pages, photos and design files. Change text here.
- `tools/build.mjs`: turns `source/` into the finished site. Runs by itself on GitHub after every change.
- `tools/check-links.mjs`: stops a change from going online if it breaks a link or photo.
- Right now this is a **test copy**: hidden from Google, no visitor tracking, and the quote and contact forms don't send anything.

## Before it can replace the real site
1. Connect the quote and contact forms (`FORM_KEY`, a Web3Forms access key, set in `.github/workflows/pages.yml`; made to be public). The real build refuses to run without it.
2. Build with `LIVE=1` and an empty `BASE`.
3. Change only the website records in the domain's DNS. Leave the email (MX, TXT) and city site records alone.
