const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const targets = [path.join(root, 'src'), path.join(root, 'prisma', 'seed.js')];
const files = [];

const collect = (targetPath) => {
  if (!fs.existsSync(targetPath)) {
    return;
  }

  const stat = fs.statSync(targetPath);

  if (stat.isFile()) {
    if (targetPath.endsWith('.js')) {
      files.push(targetPath);
    }
    return;
  }

  for (const entry of fs.readdirSync(targetPath)) {
    collect(path.join(targetPath, entry));
  }
};

targets.forEach(collect);

let hasFailure = false;

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], {
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    hasFailure = true;
  }
}

if (hasFailure) {
  process.exit(1);
}

console.log(`Checked ${files.length} backend files successfully.`);
