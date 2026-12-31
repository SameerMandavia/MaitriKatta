# Maitri Katta website

React 19, Vite, Tailwind CSS 4 and React Router.

## Run locally

1. Start the backend first (see `../Backend/README.md`). Its `FRONTEND_ORIGINS` must include `http://localhost:5173`.
2. Then, in this folder:

   ```
   npm install
   npm run dev
   ```

The site opens at <http://localhost:5173>. If the API is not at `http://localhost:8080`, copy `.env.example` to `.env`
and change `VITE_API_URL`.

Set `VITE_SITE_URL` to the public address before a production build. Link previews in WhatsApp, `sitemap.xml` and the
canonical links need it, and the build warns when it is missing. The web server must answer every unknown path with
`index.html`, and must not let browsers cache `index.html` or `admin-sw.js`. The `Caddyfile` here does all of that.

`npm test` runs the tests, `npm run lint` checks the code and `npm run build` creates the production files in `dist`.
GitHub runs all three, and the tests of the API, after every push. To put the site online, see [HOSTING.md](../HOSTING.md).

## Where to change things

| What | Where |
|---|---|
| Colours, fonts, shadows | `@theme` in `src/index.css`. `src/lib/colours.js` names the pairs that go together |
| Which spellings the search forgives | `src/lib/search.js` |
| What is asked for before the scripts have loaded, for speed | `src/lib/early.js` |
| Staff dashboard, at `/admin` (log in with an admin's email) | `src/admin` |
| Pages and their addresses | `src/routes.jsx` |
| Name, text and picture of link previews | `index.html` and `public/images/share.jpg` (1200 by 630) |
| Name and icons of the installed dashboard | `public/admin.webmanifest` and `public/icons` |
| Photos | `public/images` (see the README there) |
| Colours that dishes and offers take in turn | `src/lib/dishThemes.js` |
| Hero text and restaurant story | `src/components/landing/Hero.jsx` and `Story.jsx` |
| Announcement, hours, delivery fees, address, phone, social links, FSSAI number, policies | Settings in the staff dashboard, not this project |
| Offers, promo codes, homepage quotes | Offers and Reviews in the staff dashboard |

If you add a folder to `src` and its styles do not show up, restart `npm run dev`.

## The dashboard as an app

The dashboard can be installed on a phone or computer. It needs the production build and HTTPS (or `localhost`). Without
a connection it still opens, and says that it is offline. Orders and customer details are never stored on the device.

Checklist, on each phone:

1. Android: open `/admin` in Chrome, log in and tap **Install app**. iPhone: open `/admin` in Safari, tap Share, then
   **Add to Home Screen**.
2. Open it from the home screen. It opens on Live orders without an address bar.
3. Turn on the sound and place an order from another device. Within 15 seconds there is a sound, and on every page but
   Live orders a message with an **Open** button.
   The sound repeats until somebody touches the screen.
4. Close the app, open it again and tap anywhere. The next order rings without turning the sound on again.
5. Tap **Alert me when this is closed** and allow notifications. Close the app, lock the phone and place an order. A
   notification appears, and tapping it opens the order. On an iPhone this needs iOS 16.4 and the installed app.
6. Switch on flight mode and open the app. It says that it is offline.

The button for alerts appears once the server has its `PUSH_` settings (see `../Backend/.env.example`). Logging out ends
the alerts on that device.

The offers and testimonials sections stay hidden until there is something to show.
