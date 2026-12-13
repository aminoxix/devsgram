# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
    npx expo start
   ```

   (If not) Clear cache while starting:

   ```
    npx expo start -c
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Environment setup

Copy `.env.example` to `.env` and point `EXPO_PUBLIC_BACKEND_ENDPOINT` at the backend:

```bash
cp .env.example .env
```

- Simulator/emulator: `http://localhost:8000` works.
- Physical device: use your Mac's LAN IP instead of `localhost` (e.g. `http://192.168.x.x:8000`), and make sure the [devsgram-backend](../devsgram-backend) is running with Postgres up (see that repo's README). Phone and Mac must be on the same Wi-Fi network.

## ⚠️ Expo Go cannot run this app

This project uses native modules (LiveKit's WebRTC bindings for Live Rooms) that Expo Go does not bundle. Opening it in Expo Go installs fine but **crashes with "tried to access a native module that doesn't exist" the moment you hit "Go Live."** You must use a custom **development build** instead — either:

- `npx expo run:ios` / `npx expo run:android` (builds and installs locally), or
- an EAS development build (`eas build --profile development`) if you don't want to build locally.

For a real iPhone without a paid Apple Developer account, you can also open `ios/client.xcworkspace` in Xcode, add your Apple ID under **Settings → Apple Accounts**, select your phone, and hit Run — this uses Xcode's free "Personal Team" signing (app reinstalls needed roughly every 7 days).

Once a dev-client build is installed, start the JS bundler with:

```bash
npx expo start --dev-client --host lan
```

`--host lan` is what makes the bundler reachable from a phone on the same network. If the installed app ever shows a manual "enter server URL" prompt, use `<your-mac-lan-ip>:8081`.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
