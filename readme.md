# UnQue Lead Monitor

A React Native (Expo) app that receives Meta (Facebook) Lead Ads leads in real time. When someone submits a lead form on Facebook, the lead appears in the app dashboard automatically, with no manual refresh.

## How it works

Facebook lead form submitted
  → Meta `leadgen` webhook → Node/Express backend (via ngrok)
  → backend fetches lead details from the Graph API (Page Access Token)
  → backend emits `newLead` over Socket.IO
  → React Native app shows the lead in the dashboard


## Tech stack

React Native (Expo SDK 58), Node.js, Express.js, Socket.IO, Meta Graph API and Webhooks, ngrok, dotenv.

## Project structure

unque-lead-monitor/
├── backend/   # server.js, package.json, .env.example
├── app/       # Expo app (Lead Dashboard)
└── README.md

## Setup

1. Backend

bash
cd backend
npm install

Create `backend/.env` from `.env.example`:

META_PAGE_ACCESS_TOKEN=your_page_access_token
META_VERIFY_TOKEN=your_verify_token

- `META_PAGE_ACCESS_TOKEN`: a long-lived Page token with `leads_retrieval` access.
- `META_VERIFY_TOKEN`: any string you choose. It must match the Verify Token in Meta's webhook settings.

bash
node server.js


2. ngrok (new terminal)

bash
ngrok http 3000

The free ngrok URL changes on every restart. When it does, update the webhook Callback URL in Meta and the backend URL in the app code.

3. App

bash
cd app
npm install
npx expo install --fix

Set the backend URL in the app code to your ngrok URL, then run:

bash
npx expo start -c


Scan the QR code with Expo Go (use `--tunnel` if the phone and PC are on different networks).

## Meta configuration

1. Webhook: subscribe the Page object to `leadgen`, with Callback URL `https://<ngrok-url>/webhook` and your verify token.
2. Page subscription: `POST /{PAGE_ID}/subscribed_apps` with `subscribed_fields=leadgen`. Check it with `GET /{PAGE_ID}/subscribed_apps`.
3. Permissions: `leads_retrieval`, `pages_manage_metadata`, `pages_read_engagement`, `pages_manage_ads`, `pages_show_list`.
4. Leads Access: assign the app as a CRM for the Page in Business Settings.
5. Test: create a lead in the [Lead Ads Testing Tool](https://developers.facebook.com/tools/lead-ads-testing). Meta fills test leads with placeholder values.

## Endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /webhook` | Meta webhook verification |
| `POST /webhook` | Receives `leadgen` events, fetches the lead, emits `newLead` |
| `GET /leads` | Leads received since the server started |
| `DELETE /leads/:id` | Removes a lead |

## Common issues

- Test lead stays "Pending": the Page is not subscribed to the app (step 2 above).
- `Lead fetching failed`, code 190: the Page token expired. Generate a new long-lived token and restart the server.
- App shows `Socket connection error`: the backend URL in the app is outdated. Use the current ngrok URL.
- Expo Go says incompatible: the project SDK must match Expo Go (`npx expo install expo@^58.0.0 --fix`).

## Limitations

- Leads are stored in memory and cleared when the server restarts.
- The Meta app is in Development mode, which is enough for test leads and app role holders.

## Security

Never commit `.env` (it is in `.gitignore`), and rotate any token that has been exposed.

## Author

Shristi Vishnoi
