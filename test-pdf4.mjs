import { PDFParse } from 'pdf-parse';
import fs from 'fs';

const buffer = fs.readFileSync('attached_assets/AVA+CG_Dinner+Menu+Phase+1_102125_1763677119379.pdf');
try {
  const pdfParse = new PDFParse(buffer);
  const data = await pdfParse.parse();
  console.log('✅ SUCCESS: PDF parsing works!');
  console.log('Text length:', data.text.length);
  console.log('First 500 chars:', data.text.slice(0, 500));
  console.log('Pages:', data.numPages);
} catch (err) {
  console.error('❌ FAILED:', err.message);
  console.error(err.stack);
}
