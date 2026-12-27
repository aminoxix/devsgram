const { withGradleProperties } = require("expo/config-plugins");

const KEY = "android.r8.strictFullModeForKeepRules";

/**
 * Release builds only: lets R8 read keep rules the way it did before AGP 9,
 * where keeping a class also kept its empty constructor.
 *
 * The ad SDK brings in androidx.work 2.7.0 and androidx.room 2.2.5, whose
 * rules rely on that. Without this the app crashes as it opens ("Failed to
 * create an instance of androidx.work.impl.WorkDatabase"). Can go once every
 * library ships rules that name the constructor.
 */
module.exports = (config) =>
  withGradleProperties(config, (config) => {
    config.modResults = config.modResults.filter((item) => item.type !== "property" || item.key !== KEY);
    config.modResults.push({ type: "property", key: KEY, value: "false" });
    return config;
  });
