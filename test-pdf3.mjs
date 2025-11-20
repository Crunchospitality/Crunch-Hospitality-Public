import * as pdfParseModule from 'pdf-parse';
import fs from 'fs';

console.log('Module keys:', Object.keys(pdfParseModule));
console.log('Module:', pdfParseModule);

const buffer = fs.readFileSync('attached_assets/AVA+CG_Dinner+Menu+Phase+1_102125_1763677119379.pdf');
try {
  // Try different ways to access the parser
  if (typeof pdfParseModule === 'function') {
    const data = await pdfParseModule(buffer);
    console.log('✅ Direct function worked!');
  } else if (pdfParseModule.default) {
    const data = await pdfParseModule.default(buffer);
    console.log('✅ .default worked!');
  } else if (pdfParseModule.parse) {
    const data = await pdfParseModule.parse(buffer);
    console.log('✅ .parse worked!');
  }
} catch (err) {
  console.error('❌ FAILED:', err.message);
}
