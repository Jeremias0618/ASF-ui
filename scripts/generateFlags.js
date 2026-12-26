const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const LOCALE_DIR = path.join(ROOT_DIR, 'src', 'i18n', 'locale');
const GENERATED_DIR = path.join(ROOT_DIR, 'generated');
const FLAGS_FILE = path.join(GENERATED_DIR, 'flags.js');

module.exports = function generateFlags() {
  const files = fs.readdirSync(LOCALE_DIR);

  const countries = files
    .filter(fileName => fileName.endsWith('.json'))
    .filter(fileName => fileName !== 'lol-US.json') // Ignore LOLCAT file since 'svg-country-flags' does not support it
    .filter(fileName => fileName !== 'ca-ES.json') // Ignore Catalan file since 'svg-country-flags' does not support it
    .map(fileName => ((fileName === 'default.json') ? 'en-US' : fileName.replace('.json', '')))
    .map(locale => ((locale === 'sr-CS') ? 'rs' : locale.split('-')[1].toLowerCase()));

  const fileContent = countries
    .map(country => `export { default as ${country} } from 'svg-country-flags/png100px/${country}.png';`)
    .join('\n');

  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  fs.writeFileSync(FLAGS_FILE, fileContent);
};

if (require.main === module) {
  module.exports();
}
