const fs = require('fs');
const path = require('path');

const localeDir = path.resolve(__dirname, '../src/i18n/locale');
const english = JSON.parse(fs.readFileSync(path.join(localeDir, 'default.json'), 'utf8'));
const spanish = JSON.parse(fs.readFileSync(path.join(localeDir, 'es-ES.json'), 'utf8'));

const englishKeys = Object.keys(english);
const spanishKeys = Object.keys(spanish);
const missingSpanish = englishKeys.filter(key => !(key in spanish));
const missingEnglish = spanishKeys.filter(key => !(key in english));

if (missingSpanish.length || missingEnglish.length) {
  if (missingSpanish.length) {
    console.error(`Missing in es-ES.json: ${missingSpanish.join(', ')}`);
  }
  if (missingEnglish.length) {
    console.error(`Missing in default.json: ${missingEnglish.join(', ')}`);
  }
  process.exit(1);
}

console.log(`i18n keys match: ${englishKeys.length} EN / ${spanishKeys.length} ES`);
