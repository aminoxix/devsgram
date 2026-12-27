# 🧑‍💻 devsgram

### Instagram-style social, built for developers — games, study tools, and AI built in.

[Screenshots](#screenshots) · [Features](#features) · [Tech stack](#tech-stack) · [Running locally](#running-locally)

---

## Screenshots

<p align="center">
  <img src="./assets/screenshots/profile.png" width="45%" alt="Profile screen — commits, loops, streak, and XP" />
  <img src="./assets/screenshots/discover.png" width="45%" alt="Discover grid — search and explore commits and loops" />
</p>

<details>
<summary>More screenshots</summary>
<br />

<p align="center">
  <img src="./assets/screenshots/home-feed.png" width="45%" alt="Home feed with AI commit summary and tags" />
  <img src="./assets/screenshots/communities.png" width="45%" alt="Community channels and Live Rooms" />
</p>
<p align="center">
  <img src="./assets/screenshots/loops.png" width="45%" alt="Loops feed" />
  <img src="./assets/screenshots/chat.png" width="45%" alt="Direct messages" />
</p>
<p align="center">
  <img src="./assets/screenshots/leaderboard.png" width="45%" alt="Daily streaks and leaderboard" />
</p>

</details>

## ✨ Features

- **Core social** — auth, profiles, follow, Instagram-style explore/search grid, likes, comments
- **AI commit intelligence** — every commit gets an AI-generated summary and tags, plus on-demand "explain this code" for any snippet
- **Loops & Stories** — short-form video feed and 24h-expiry stories
- **Communities** — Discord-style channels, posting, and multi-role moderation
- **Live Rooms** — real-time audio rooms (LiveKit-backed), with speaking indicators
- **Gamification** — daily streaks and a leaderboard
- **Direct messages** — one-to-one chat between developers

## ⚙️ stack played well

[![Expo](https://img.shields.io/badge/expo-1C1E24?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev) [![React Native](https://img.shields.io/badge/react%20native-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)](https://reactnative.dev) [![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org) [![Expo Router](https://img.shields.io/badge/expo%20router-000020?style=for-the-badge&logo=expo&logoColor=white)](https://docs.expo.dev/router/introduction/) [![LiveKit](https://img.shields.io/badge/livekit-FF2D55?style=for-the-badge&logo=webrtc&logoColor=white)](https://livekit.io)

## 🛠 running locally

1. Install dependencies

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and point `EXPO_PUBLIC_BACKEND_ENDPOINT` at the backend:

   ```bash
   cp .env.example .env
   ```

   - Simulator/emulator: `http://localhost:8000` works.
   - Physical device: use your Mac's LAN IP instead of `localhost` (e.g. `http://192.168.x.x:8000`), and make sure [devsgram-backend](../devsgram-backend) is running with Postgres up (see that repo's README). Phone and Mac must be on the same Wi-Fi network.

3. Start the app

   ```bash
   npx expo start
   ```

   Clear the cache if something looks stale: `npx expo start -c`.

### ⚠️ Expo Go cannot run this app

This project uses native modules (LiveKit's WebRTC bindings for Live Rooms, and the Google Mobile Ads SDK) that Expo Go does not bundle. Opening it in Expo Go installs fine but **crashes with "tried to access a native module that doesn't exist" the moment you hit "Go Live."** You need a custom **development build** instead — either:

- `npx expo run:ios` / `npx expo run:android` (builds and installs locally), or
- an EAS development build (`eas build --profile development`) if you don't want to build locally.

For a real iPhone without a paid Apple Developer account, you can also open `ios/devsgram.xcworkspace` in Xcode, add your Apple ID under **Settings → Apple Accounts**, select your phone, and hit Run — this uses Xcode's free "Personal Team" signing (app reinstalls needed roughly every 7 days).

Once a dev-client build is installed, start the JS bundler with:

```bash
npx expo start --dev-client --host lan
```

`--host lan` is what makes the bundler reachable from a phone on the same network. If the installed app ever shows a manual "enter server URL" prompt, use `<your-mac-lan-ip>:8081`.

### Ads

The iOS and Android apps show native ads in the feed, Discover and stories (never on the web). Everything ad-related lives in `lib/ads` and `components/ads`; placements and frequency are in `lib/ads/config.ts`.

- **Development builds always show Google's test ads**, so there's nothing to set up to work on them. Set `EXPO_PUBLIC_ADS_DEBUG_GEOGRAPHY=EEA` to see the consent form in a simulator.
- **Release builds** need the AdMob app IDs (`ADMOB_IOS_APP_ID`, `ADMOB_ANDROID_APP_ID`) and one native ad unit per placement (`EXPO_PUBLIC_ADMOB_*`), all listed in `.env.example`. A placement without a unit ID shows no ads. The `preview` EAS profile uses test ads.
- **Meta Audience Network** is mediated through AdMob: its adapter is already in the app, so adding Meta as a mediation source in the AdMob console is enough, with no code change.

## 📰 license

> © 2026 aminoxix. All rights reserved.

<hr>

### built with ♡ by

> **profile** <a href="https://aminoxix.vercel.app" target="_blank" rel="noopener">@aminoxix</a> &nbsp;&middot;&nbsp; **x** <a href="https://twitter.com/aminoxix" target="_blank" rel="noopener">@aminoxix</a>
