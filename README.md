# Sweet Revenge Honolulu — website concept

A website and owner dashboard concept for [Sweet Revenge Honolulu](https://www.sweetrevengehonolulu.com) ("Hawaii's First Pie Wagon"), by Studio 1801. Built on the same code as the Frenchy's Cake Designs prototype, with ordering changed to match how Sweet Revenge really takes orders.

- **`/`** — homepage in the approved bakery layout (red, cream and wine): hero with three pies, "The proof is in the pie" with line illustrations, Best sellers, "The magic behind the pies", "Ready to claim your slice?" with the Join the pie crew badge, and a footer. Ordering opens in panels: **Menu** (holiday pre-order, weekly menu, FAQ), **Location** (pickup spots and times), **NEW!** (weekly order form), the cart icon, and the best-seller cards.
- **`/studio`** — owner dashboard: new orders to confirm, bake list, kitchen board, pickup days, payments, customers, menus (holiday and weekly, prices, limits, pickup spots), website editor.

## How ordering works here
- **Holiday pre-orders** go through the cart. Each pickup spot and day becomes its own order, starting at "baking". Limits are per pie and count down automatically.
- **Weekly orders** go through the form, as they do today: no email needed, pay at pickup, and they arrive as "New order" for Kathy to confirm. A delivery address is only a request, noted on the order.
- Order flow: New order, Baking, Ready, Picked up.

## Images and styles
- `public/images/gen/` holds the images made with Vercel AI Gateway (openai/gpt-image-2): hero, proof photo, three line illustrations, four best sellers, two magic photos and the pie box. They are AI images, not photos of Kathy's pies; swap in real photos when the shoot is done (same file names).
- `src/ct.css` styles the homepage. `src/site.css` is generated from `src/styles.css` by `python3 scripts/site-css.py` (it turns the dashboard's pink palette red and cream for the order panels). Re-run it after editing `styles.css`. The dashboard uses the same `site.css`, generated as `src/studio.css` with darker secondary text, plus `src/studio-theme.css` for its red header band and layout touches, so it matches the website.
- Fonts are self-hosted from npm: Bodoni Moda and Lato.

## Placeholders to replace
- Weekly pickup spots and dates (sample week of Dec 15 to 18), pie limits, and sizes for custard, chiffon and pumpkin pies.
- 9" holiday prices (guesses, except Pumpkin Pie), FAQ, terms and story text.
- All dashboard orders and customers are sample data. Reviews are samples and switched off.
- Card payment is a demo; nothing is charged.

### Going live with Resend

`MAIL_LIVE` is `false` in `src/components/Dashboard.jsx`, so emails are only saved, not sent.

1. Create a Resend account, verify the sending domain, and make an API key.
2. In Vercel > Project > Settings > Environment Variables add the keys from `.env.example`.
3. Set `MAIL_LIVE = true` and send the `x-dashboard-token` header in `post()`.
4. Redeploy. The dashboard calls `POST /api/send-order-email`.

Replies: `MAIL_REPLY_TO` sends replies to Kathy's inbox. To show them inside the dashboard, use Resend inbound email and save them to an `order_messages` table (order_id, direction, template, subject, body, status, provider_id, created_at).
