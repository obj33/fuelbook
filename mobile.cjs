// Stage only trusted local diary assets in each mobile target.
const fs=require('node:fs');
for(const dir of ['Web','src/main/assets','src/main/java']) fs.mkdirSync(dir,{recursive:true});
for(const file of ['index.html','app.js','health.js','style.css','scanner.js','lookup.js','calories.js','eng.traineddata','tesseract.min.js','worker.min.js','tesseract-core-lstm.js','tesseract-core-lstm.wasm','NOTICE.txt']) {
  for(const dir of ['Web','src/main/assets']) fs.copyFileSync(file,dir+'/'+file);
}
fs.copyFileSync('MainActivity.kt','src/main/java/MainActivity.kt');
fs.copyFileSync('AndroidManifest.xml','src/main/AndroidManifest.xml');
