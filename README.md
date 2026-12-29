# Fuelbook

A mobile-friendly nutrition diary with a seven-day view and an optional C++ reporting tool.

## Start tracking

Open **index.html** in a modern browser, or run `python3 -m http.server 8000` in the project directory and visit http://localhost:8000. Use the same browser and address each time for consistent storage.

1. Set your own daily targets under **Edit goals**. The starting numbers are examples.
2. Choose a date and select **Log food**. Enter the nutrition label per serving and the number of servings. For a label per 100 g, use 1.5 servings for 150 g.
3. Tap an entry to change or delete it. Select a chart bar to revisit a day.
4. Export the seven days ending on the selected date with **Export CSV**.

HTML and CSS provide the layout. JavaScript multiplies label values by serving count and calculates net carbs as total carbohydrate minus fiber. If a label already excludes fiber, enter zero in the fiber field. Calories use the entered value independently of the macro targets.

Logs and goals stay in browser local storage. Clearing site data removes them. CSV exports contain daily totals only. There is no cloud sync or import.

## Weekly report

Build the optional C++17 command-line program and pass it an exported file. It prints totals and averages over logged days only.

```sh
g++ -std=c++17 -Wall -Wextra weekly.cpp -o weekly
./weekly path/to/export.csv
```

## Test

After compiling, run `node test.cjs` with Node.js 20 or later. The test uses a minimal DOM stub to check portion scaling, navigation, editing, deletion and CSV compatibility with the C++ executable.

## Mobile health connections

Development builds for iPhone and Android include manual one-way nutrition export. Native compilation and device testing are pending. Run **node mobile.cjs** from the repository root before building and after any web or Android source change. This stages local copies in Web and src. Run **node health-test.cjs** for the simulated bridges and nutrition checks.

### iPhone

On macOS with Xcode and XcodeGen installed, run `xcodegen generate` and open Fuelbook.xcodeproj. Choose your signing team and a unique bundle ID with HealthKit enabled. Confirm the HealthKit capability and Health Update usage description, then build on an iPhone running iOS 16 or later.

### Android

Use JDK 17, Gradle 8.11.1 and Android SDK 36. Set ANDROID_HOME and run `gradle assembleDebug` from the root. Install build/outputs/apk/debug/Fuelbook-debug.apk (the filename may vary) on Android 9 or newer. Install or update Health Connect on supported Android versions below 14.

### Sharing and privacy

Log food inside the installed app. Browser storage is separate and CSV download is browser-only. Under Health connections, tap Share, review the selected date and choose Allow & send. Allow all five nutrition writes on iOS or Nutrition write access on Android. Fuelbook requests no health read access. It sends calories, protein, total carbs, fat and fiber without individual food names. No background sync runs.

Send again after edits. Stable day identifiers and increasing versions are designed to replace previous Fuelbook totals. If you clear a day, remove the old export in Apple Health or Health Connect. Revoke permission there at any time. Avoid exporting overlapping diaries from other apps.

### Device verification

Use a test profile. Deny permission and check the message. Grant access and share 1.5 servings of an entry with 300 kcal, 18 g protein, 20 g total carbs, 16 g fat and 4 g fiber. Verify 450 kcal, 27 g protein, 30 g total carbs, 24 g fat and 6 g fiber. Send twice and verify totals stay unchanged. Change servings to 2, resend and verify 600 kcal. Check that a different day is untouched.
