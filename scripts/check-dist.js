const fs = require('fs');
const path = require('path');

const dist = path.resolve(process.argv[2] || path.join(__dirname, '../dist'));
const forbiddenName = [
  /\.map$/i,
  /ipc-password/i,
  /\.maFile$/i,
  /(^|[\\/])\.env($|\.)/i,
  /\.log$/i,
  /\.pid$/i,
  /\.(pem|key|pfx|p12|crt|cer)$/i,
  /(^|[\\/])ASF\.json$/i,
  /\.bot\.json$/i,
  /(^|[\\/])config[\\/]/i,
  /(^|[\\/])\.git([\\/]|$)/i,
  /(^|[\\/])node_modules([\\/]|$)/i,
  /\.(vue|scss|sass|less|ts|tsx)$/i,
  /(^|[\\/])package(-lock)?\.json$/i,
  /(^|[\\/])pnpm-lock\.yaml$/i,
  /(^|[\\/])webpack\.config/i,
  /(^|[\\/])\.eslintrc/i,
];

const privatePath = [
  /[A-Za-z]:\\Users\\[^\\/]+/i,
  /[A-Za-z]:\/Users\/[^\\/]+/i,
  /\/Users\/[^/\s]+(?:\/|$)/,
  /\/home\/[^/\s]+(?:\/|$)/,
  /\/root(?:\/|$)/,
  /[A-Za-z]:\\(?:GitHub|Projects|src|dev)\\/i,
];

const privateContent = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/,
];

function walk(directory, files = [], links = []) {
  fs.readdirSync(directory, { withFileTypes: true }).forEach(entry => {
    const fullPath = path.join(directory, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (stat.isSymbolicLink()) {
      links.push(fullPath);
      return;
    }
    if (stat.isDirectory()) walk(fullPath, files, links);
    else files.push(fullPath);
  });
  return { files, links };
}

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error(`${dist}${path.sep}index.html is missing.`);
  process.exit(1);
}

const { files, links } = walk(dist);
if (links.length) {
  console.error('Distribution contains unexpected symbolic links:');
  links.forEach(file => console.error(`- ${path.relative(dist, file)}`));
  process.exit(1);
}

const blocked = files.filter(file => {
  const relative = path.relative(dist, file);
  return forbiddenName.some(pattern => pattern.test(relative) || pattern.test(file));
});
if (blocked.length) {
  console.error('Distribution contains forbidden files:');
  blocked.forEach(file => console.error(`- ${path.relative(dist, file)}`));
  process.exit(1);
}

const leaked = files.filter(file => {
  if (!/\.(js|css|html|json|txt|svg|map)$/i.test(file)) return false;
  const text = fs.readFileSync(file, 'utf8');
  return privatePath.some(pattern => pattern.test(text))
    || privateContent.some(pattern => pattern.test(text));
});

if (leaked.length) {
  console.error('Distribution contains local filesystem paths or private key material:');
  leaked.forEach(file => console.error(`- ${path.relative(dist, file)}`));
  process.exit(1);
}

const bomSelectors = files.filter(file => {
  if (!/\.js$/i.test(file)) return false;
  const text = fs.readFileSync(file, 'utf8');
  return /\\ufeff\./i.test(text) || text.includes('\ufeff.');
});
if (bomSelectors.length) {
  console.error('Distribution CSS selectors are prefixed with a UTF-8 BOM:');
  bomSelectors.forEach(file => console.error(`- ${path.relative(dist, file)}`));
  process.exit(1);
}

console.log(`dist OK: ${files.length} files, no source maps, private files, symlinks, local paths or BOM-prefixed CSS selectors`);
