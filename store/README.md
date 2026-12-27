# Store listing and ad network setup

What the stores and ad networks need from outside the app, and where each
piece lives.

## App identity

| | |
|---|---|
| App name | Devsgram (under the icon and in the stores; `devsgram` everywhere else) |
| Android package / iOS bundle ID | `com.aminoxix.devsgram` (permanent on Google Play once the app is created) |
| Link scheme | `devsgram://` |

The Expo/EAS project slug stays `client`, because the EAS project ID in `app.json` is tied to it. Users never see the slug.

## Links for Play Console

These are served by GitHub Pages from `docs/`, which is generated from `constants/legal.ts` (`npm run legal:pages`). `npm test` fails if `docs/` is out of date.

| Play Console field | URL |
|---|---|
| Privacy policy (App content → Privacy policy) | https://aminoxix.github.io/devsgram/privacy.html |
| Delete account URL (App content → Data safety → Data deletion) | https://aminoxix.github.io/devsgram/delete-account.html |
| Terms of service (optional, store listing) | https://aminoxix.github.io/devsgram/terms.html |
| Website (Store listing → Contact details) | https://aminoxix.vercel.app |

## app-ads.txt

AdMob and Meta check `app-ads.txt` at the root of the **website** on the store listing, so it goes on https://aminoxix.vercel.app, not here.

1. Fill in your AdMob publisher ID in [`app-ads.txt`](app-ads.txt), plus Meta's line once you have it.
2. Copy the file into the website's project so it's served at `https://aminoxix.vercel.app/app-ads.txt`. For Next.js or Vite that's the `public/` folder.
3. Use that same website in the Play store listing. AdMob checks the file within about a day of the listing going live.
