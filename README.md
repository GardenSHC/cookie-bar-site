# The Cookie Bar website

The lookbook website for The Cookie Bar (custom printed cookies, Lakewood, NJ).

## What is here

- `site/` is the website: one page (`index.html`) and the photos in `site/i/`.
- `site/_worker.js` saves email sign-ups and contact-form messages. `site/_routes.json` makes sure only `/api/*` runs it.
- `wrangler.toml` tells Cloudflare Pages where the site is and which database to use.

## How it is published

Cloudflare Pages is linked to this repository. Every change pushed to `main` goes live automatically.

Pages settings: build command `exit 0`, build output directory `site`.

## Where sign-ups and messages go

They are saved in the Cloudflare D1 database `cookiebar`:

- `signups`: email, created_at
- `messages`: name, email, phone, message, created_at

## Email alerts for new messages

`notify/` is a small separate Cloudflare Worker, `cookie-bar-notify`. Once a minute it looks for
contact-form messages that have not been emailed yet and sends each one to thecookiebarnj@gmail.com
(the address must be verified under Email Routing, Destination addresses, in Cloudflare).
It is deployed by Cloudflare from this repository with the root directory set to `notify`.
