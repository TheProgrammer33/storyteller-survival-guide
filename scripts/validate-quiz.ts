// Validates the quiz bank. Run: npm run validate-quiz
import { validateBank } from '../src/rules/quiz/validate';

const report = validateBank();
console.log(`Questions by set: ${JSON.stringify(report.counts)}`);
console.log(`Written: ${report.written}. By set and level: ${JSON.stringify(report.levels)}`);
console.log(`Experimental coverage: ${report.experimentalCoverage.covered} of ${report.experimentalCoverage.total}`);
if (report.problems.length) {
  console.error(`${report.problems.length} problems:\n${report.problems.join('\n')}`);
  process.exit(1);
}
console.log('The quiz bank is valid.');
