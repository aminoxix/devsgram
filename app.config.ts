import type { ConfigContext, ExpoConfig } from "expo/config";

// Extends app.json with the ad SDK plugins, whose app IDs come from the
// environment so real ones can be set per EAS profile (eas env / eas.json
// "env") without a code change. Without them the build uses Google's public
// sample app IDs, which only ever serve test ads.
//
// Meta Audience Network is not configured here: it reaches the app through
// AdMob mediation. The adapter plugin below links Meta's SDK; turning Meta on
// is done in the AdMob console (a mediation group with Meta's placement IDs).

const GOOGLE_SAMPLE_APP_IDS = {
  ios: "ca-app-pub-3940256099942544~1458002511",
  android: "ca-app-pub-3940256099942544~3347511713",
};

// Ad networks allowed to attribute installs on iOS (SKAdNetwork). Google's
// and Meta's own IDs; add any other mediation partner's here when one is
// added in the AdMob console.
const SK_AD_NETWORK_ITEMS = [
  "cstr6suwn9.skadnetwork", // Google
  "v9wttpbfk9.skadnetwork", // Meta
  "n38lu8286q.skadnetwork", // Meta
];

// A release build with real ad unit IDs but no matching app ID would ship
// Google's sample app ID, and every real ad request would fail. Say so at
// build time rather than finding out from an empty AdMob report.
for (const [platform, appIdVar] of [
  ["IOS", "ADMOB_IOS_APP_ID"],
  ["ANDROID", "ADMOB_ANDROID_APP_ID"],
] as const) {
  const hasRealUnits = ["FEED", "DISCOVER", "STORIES"].some((p) => process.env[`EXPO_PUBLIC_ADMOB_${p}_${platform}`]);
  if (hasRealUnits && !process.env[appIdVar]) {
    console.warn(
      `[ads] EXPO_PUBLIC_ADMOB_*_${platform} unit IDs are set but ${appIdVar} isn't: this build uses Google's sample app ID and real ads won't load.`,
    );
  }
}

const TRACKING_PERMISSION =
  "devsgram uses this to show you more relevant ads. You'll still see the same number of ads if you say no.";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  plugins: [
    ...(config.plugins ?? []),
    [
      "react-native-google-mobile-ads",
      {
        iosAppId: process.env.ADMOB_IOS_APP_ID || GOOGLE_SAMPLE_APP_IDS.ios,
        androidAppId: process.env.ADMOB_ANDROID_APP_ID || GOOGLE_SAMPLE_APP_IDS.android,
        // Nothing is measured until consent has been gathered and the SDK is
        // initialized from lib/ads.
        delayAppMeasurementInit: true,
        skAdNetworkItems: SK_AD_NETWORK_ITEMS,
        userTrackingUsageDescription: TRACKING_PERMISSION,
      },
    ],
    "@react-native-google-mobile-ads/facebook",
    ["expo-tracking-transparency", { userTrackingPermission: TRACKING_PERMISSION }],
    "./plugins/with-legacy-keep-rules",
  ],
});
