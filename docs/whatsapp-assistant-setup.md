# Seentrads WhatsApp assistant: setup

The assistant answers customers on WhatsApp 24/7 using Claude. It knows the catalogue (product tags like ST-CAP-001), the location, the 24/7 hours and how to take an order, and hands anything it cannot answer to a person. The code is `api/whatsapp.js`; the business facts are in `api/_knowledge.js`.

## 1. Meta (WhatsApp Cloud API)
1. Create or open your Meta Business account, then create an app at developers.facebook.com (type: Business) and add the **WhatsApp** product.
2. Choose the number. A number that is already on the WhatsApp Business app can only be used with the Cloud API if Meta offers "connect your existing WhatsApp Business app" for it, or if you migrate it (which switches the app off on that number). If neither suits you, use a separate number for the assistant. Check what Meta offers for +234 704 401 4405 under WhatsApp Manager before deciding.
3. Create a **System User** in Business Settings, give it the app and the WhatsApp Business Account, and generate a token with `whatsapp_business_messaging` and `whatsapp_business_management`. This is `WHATSAPP_TOKEN` and does not expire.
4. Copy the **Phone number ID** (WhatsApp > API Setup). This is `WHATSAPP_PHONE_NUMBER_ID`.
5. Copy the **App secret** (App settings > Basic). This is `META_APP_SECRET`.

## 2. Vercel environment variables (Project > Settings > Environment Variables)
| Name | Value |
|---|---|
| `WHATSAPP_VERIFY_TOKEN` | any long random string you invent |
| `WHATSAPP_TOKEN` | the System User token |
| `WHATSAPP_PHONE_NUMBER_ID` | from step 4 |
| `META_APP_SECRET` | from step 5 |
| `ANTHROPIC_API_KEY` | from console.anthropic.com |
| `OWNER_WHATSAPP` (optional) | your number as digits, e.g. `2348012345678`, to be pinged when a customer needs a person |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (optional) | free Upstash Redis database; gives the assistant reliable memory of each conversation |

Redeploy after saving the variables.

## 3. Connect the webhook
In the Meta app: WhatsApp > Configuration > Webhook.
- Callback URL: `https://seentrads.vercel.app/api/whatsapp`
- Verify token: the value of `WHATSAPP_VERIFY_TOKEN`
- Click Verify and save, then subscribe to the **messages** field.

## 4. Test
Send a message to the number from your own phone. You should get a reply in a few seconds. If not, open Vercel > Logs and look at `/api/whatsapp`.
- `Bad signature` (401): `META_APP_SECRET` is wrong.
- `Anthropic 401`: `ANTHROPIC_API_KEY` is wrong.
- Reply fails with 401/403 from WhatsApp: token or phone number ID is wrong.

## Notes
- Prices: add them to `PRICE` in `api/_knowledge.js` (and in `index.html`). Until then the assistant says the team confirms prices.
- Free-form replies work inside WhatsApp's 24 hour customer-service window, which starts whenever the customer messages you. The owner alert uses the same rule, so it reaches you only if you messaged the number in the last 24 hours; for a guaranteed alert, set up an approved message template.
- Without Upstash, memory is kept per server instance, so a long chat can occasionally lose its earlier context.
- Each customer is limited to 40 messages an hour.
- Costs: Claude usage is small per message with the default Haiku model. Meta's own WhatsApp pricing applies; check their current rates.
- Run the tests with `npm test`.

---

# Google Sheet (products and orders)

One sheet runs prices, sold-out status and orders for both WhatsApp and the website chat.

1. Create a Google Sheet with three tabs named exactly `Products`, `Orders` and `Visits`.
2. Import `data/products.csv` into `Products` and `data/orders-header.csv` into `Orders`, and `data/visits-header.csv` into `Visits` (File > Import, replace current sheet).
3. Fill in `Price (NGN)` for each tag. Type `Sold out` in `Status` to stop sales of a tag. Leave blank for in stock. Blank price shows "Price on enquiry".
4. Products tab: File > Share > Publish to web > choose the `Products` tab and **CSV** > Publish. Copy the link into the Vercel env var `PRODUCTS_CSV_URL`.
5. Extensions > Apps Script. Paste `apps-script/Code.gs`. Change `SECRET` to a long random string. Deploy > New deployment > Web app > Execute as **Me**, access **Anyone**. Copy the web app URL into `ORDERS_WEBHOOK_URL`, and put the same secret in `ORDERS_KEY`.
6. Redeploy on Vercel so the new variables apply.

Only product tags already in the catalogue can be ordered. Prices update on the site and in both assistants within about 5 minutes.

New environment variables: `PRODUCTS_CSV_URL`, `ORDERS_WEBHOOK_URL`, `ORDERS_KEY`. Keep them in Vercel, never in the repo.

Each order gets an ID like `ST-ORD-251221-AB12` and a shareable summary page at `/order/<id>`.

## Guided shopping, photos and visits
The assistant welcomes customers (shop, order, visit, talk to the team), asks type, size and budget, shows only matching in-stock products with their real photos from `assets/img/`, and records showroom visits in the `Visits` tab (ID like `ST-VIS-251225-AB12`). Budget matching needs prices in the `Products` tab. After editing `Code.gs`, redeploy the Apps Script (Deploy > Manage deployments > edit > New version).

## Search pages
`node tools/build-pages.js` regenerates `/p/<id>/`, `/collections/<slug>/` and `sitemap.xml` from the catalogue. Run it and commit after changing products or copy. Set `SITE_URL` if the live domain differs from `https://www.seentrads.com`.
