const vm = require('vm');
const fs = require('fs');

const indexHtml = fs.readFileSync('docs/index.html', 'utf8');
const scriptMatch = indexHtml.match(/<script>([\s\S]*?)<\/script>/g);
let errors = 0;
if (scriptMatch) {
  scriptMatch.forEach((s, idx) => {
    const code = s.replace(/<script>/, '').replace(/<\/script>/, '');
    try {
      new vm.Script(code);
    } catch(err) {
      console.error('Syntax error in script ' + idx + ':', err);
      errors++;
    }
  });
}
if (errors === 0) {
  console.log('ALL SCRIPTS COMPILED WITH ZERO SYNTAX ERRORS!');
} else {
  process.exit(1);
}
