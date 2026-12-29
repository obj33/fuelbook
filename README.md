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
