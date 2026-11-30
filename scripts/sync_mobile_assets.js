const fs = require('fs');

fs.copyFileSync('docs/index.html', 'mobile/www/index.html');
fs.copyFileSync('docs/index.html', 'mobile/demo.html');
console.log('Synchronized docs/index.html to mobile/www/index.html and mobile/demo.html successfully!');
