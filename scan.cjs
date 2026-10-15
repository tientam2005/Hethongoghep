const fs = require('fs');

function checkFile(file) {
  console.log('=== Checking', file, '===');
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  const keywords = ['Bản FE', 'Hộp mail', 'thử luồng', 'chú thích', 'ghi chú', 'mô phỏng', 'mẫu', 'tiện ích', 'demo'];
  lines.forEach((line, idx) => {
    keywords.forEach(kw => {
      let pos = 0;
      while ((pos = line.toLowerCase().indexOf(kw.toLowerCase(), pos)) !== -1) {
        const snippet = line.substring(Math.max(0, pos - 40), Math.min(line.length, pos + 60));
        console.log(`Line ${idx + 1} [kw: ${kw}]: ...${snippet.trim()}...`);
        pos += kw.length;
      }
    });
  });
}

checkFile('dist/app.js');
checkFile('dist/domain.js');
checkFile('dist/index.html');
