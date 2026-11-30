const fs = require('fs');
const content = fs.readFileSync('docs/index.html', 'utf8');
console.log('has projectPlanningTabContent?', content.includes('id="projectPlanningTabContent"'));
console.log('has projectMembersTabContent?', content.includes('id="projectMembersTabContent"'));
console.log('has projectProductivityTabContent?', content.includes('id="projectProductivityTabContent"'));
console.log('has projectFinancesTabContent?', content.includes('id="projectFinancesTabContent"'));
console.log('how many switchProjectTab?', (content.match(/function switchProjectTab/g) || []).length);
