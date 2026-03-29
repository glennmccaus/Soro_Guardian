import React from "react";
import { Watch, Activity, Heart, Smartphone, Scale } from "lucide-react";

export const DEVICE_CATALOG = [
  {
    type: "apple_healthkit",
    brand: "Apple",
    name: "Apple Health",
    subtitle: "iPhone & Apple Watch",
    icon: "🍎",
    color: "gray",
    connectionMethod: "deeplink",
    metrics: ["Heart Rate", "Blood Oxygen", "ECG", "Sleep", "Steps", "HRV", "Respiratory Rate", "Calories"],
    description: "Import all health data from iPhone's Health app including Apple Watch metrics.",
    instructions: [
      "Open the Health app on your iPhone",
      "Go to Sharing → Apps → SORO Guardian",
      "Toggle on all health categories you wish to share",
      "Tap 'Allow' to grant permission"
    ],
    note: "Requires iPhone with iOS 16+ and the SORO app installed."
  },
  {
    type: "fitbit",
    brand: "Fitbit / Google",
    name: "Fitbit",
    subtitle: "All Fitbit devices",
    icon: "🔵",
    color: "teal",
    connectionMethod: "oauth",
    metrics: ["Heart Rate", "Steps", "Sleep Stages", "SpO2", "Active Zone Minutes", "Calories", "Stress Score"],
    description: "Connect your Fitbit account to automatically import activity and wellness data.",
    instructions: [
      "Click 'Connect Fitbit' below",
      "You'll be redirected to Fitbit's login page",
      "Sign in with your Fitbit/Google account",
      "Allow SORO to access your health data",
      "You'll be returned here automatically"
    ],
    note: "Syncs every 15 minutes when your Fitbit syncs to the Fitbit app."
  },
  {
    type: "garmin_watch",
    brand: "Garmin",
    name: "Garmin Connect",
    subtitle: "All Garmin wearables",
    icon: "🟢",
    color: "cyan",
    connectionMethod: "oauth",
    metrics: ["Heart Rate", "VO2 Max", "Training Load", "Steps", "Sleep", "Body Battery", "Stress", "HRV"],
    description: "Connect Garmin Connect to import fitness and wellness data from all Garmin devices.",
    instructions: [
      "Click 'Connect Garmin' below",
      "Sign in with your Garmin Connect credentials",
      "Authorise data access for SORO Guardian",
      "Your data will start importing within minutes"
    ],
    note: "Data is pulled from your Garmin Connect account, not directly from the watch."
  },
  {
    type: "samsung_watch",
    brand: "Samsung",
    name: "Samsung Health",
    subtitle: "Galaxy Watch 4, 5, 6, 7 & phones",
    icon: "⭕",
    color: "blue",
    connectionMethod: "google_fit",
    metrics: ["Heart Rate", "Blood Oxygen", "Sleep", "Steps", "Stress", "Body Composition", "ECG"],
    description: "Sync your Galaxy Watch via Samsung Health → Google Fit. Completely free. Your watch data flows automatically once Google Fit sync is enabled in Samsung Health.",
    instructions: [
      "✅ You've already done this — Samsung Health is synced to Google Fit",
      "Now tap 'Connect Google Fit' in the Google Fit entry below to authorise SORO to read your data",
      "Once connected, SORO will automatically pull your heart rate, sleep, steps and more",
      "Data syncs every time your watch syncs to Samsung Health on your phone"
    ],
    note: "Galaxy Watch 4: no Terra needed. Samsung Health → Google Fit → SORO is completely free."
  },
  {
    type: "oura_ring",
    brand: "Oura",
    name: "Oura Ring",
    subtitle: "Gen 2 & Gen 3",
    icon: "💍",
    color: "purple",
    connectionMethod: "oauth",
    metrics: ["Readiness Score", "Sleep Score", "HRV", "Resting Heart Rate", "Temperature", "Activity", "SpO2"],
    description: "Connect your Oura account for detailed sleep, recovery and readiness insights.",
    instructions: [
      "Click 'Connect Oura' below",
      "Log in to your Oura account",
      "Grant permission to read your health data",
      "Readiness and sleep scores will start importing"
    ],
    note: "Oura provides some of the most accurate sleep and HRV data available."
  },
  {
    type: "withings_scale",
    brand: "Withings",
    name: "Withings Health Mate",
    subtitle: "Smart scales & watches",
    icon: "⚖️",
    color: "green",
    connectionMethod: "oauth",
    metrics: ["Weight", "Body Fat %", "Muscle Mass", "BMI", "Bone Mass", "Water %", "Blood Pressure", "Sleep"],
    description: "Connect Withings for body composition, blood pressure and sleep monitoring.",
    instructions: [
      "Click 'Connect Withings' below",
      "Sign in to your Withings / Nokia Health account",
      "Grant data access to SORO Guardian",
      "Step on your scale to begin importing"
    ],
    note: "Withings scales must be synced to the Health Mate app first."
  },
  {
    type: "google_fit",
    brand: "Google",
    name: "Google Fit",
    subtitle: "Android, Wear OS & Samsung Health",
    icon: "🔴",
    color: "red",
    connectionMethod: "oauth",
    metrics: ["Heart Rate", "Steps", "Calories", "Distance", "Active Minutes", "Sleep", "Weight"],
    description: "Connect Google Fit to receive data from your Galaxy Watch via Samsung Health. This is the free connection path for Samsung users — no Terra subscription needed.",
    instructions: [
      "Click 'Connect Google Fit' below",
      "Sign in with your Google account (the same one Samsung Health syncs to)",
      "Allow SORO access to your Fitness data",
      "Your Galaxy Watch data will flow automatically: Watch → Samsung Health → Google Fit → SORO"
    ],
    note: "⭐ Samsung Galaxy Watch users: this is your connection. Free, automatic, no extra apps needed."
  }
];

export const METRIC_ICONS = {
  "Heart Rate": "❤️",
  "Blood Oxygen": "🫁",
  "SpO2": "🩸",
  "ECG": "📈",
  "Sleep": "😴",
  "Sleep Stages": "🌙",
  "Steps": "👟",
  "HRV": "📊",
  "Calories": "🔥",
  "Weight": "⚖️",
  "Body Fat %": "📉",
  "BMI": "📏",
  "VO2 Max": "🏃",
  "Training Load": "💪",
  "Stress": "🧘",
  "Body Battery": "🔋",
  "Temperature": "🌡️",
  "Readiness Score": "⭐",
  "Respiratory Rate": "💨",
  "Blood Pressure": "💊",
  "Active Zone Minutes": "⚡",
};