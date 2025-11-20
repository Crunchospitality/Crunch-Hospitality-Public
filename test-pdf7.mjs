import { PDFParse } from 'pdf-parse';
import fs from 'fs';

const buffer = fs.readFileSync('attached_assets/AVA+CG_Dinner+Menu+Phase+1_102125_1763677119379.pdf');
const uint8Array = new Uint8Array(buffer);

try {
  const pdfParse = new PDFParse(uint8Array);
  const result = await pdfParse.getText();
  console.log('✅ SUCCESS: PDF parsing works perfectly!');
  console.log('Text length:', result.text.length);
  console.log('Pages:', result.numPages);
  console.log('\n=== First 800 characters of extracted text ===');
  console.log(result.text.slice(0, 800));
} catch (err) {
  console.error('❌ FAILED:', err.message);
}
