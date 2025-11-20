import { PDFParse } from 'pdf-parse';
import fs from 'fs';

const buffer = fs.readFileSync('attached_assets/AVA+CG_Dinner+Menu+Phase+1_102125_1763677119379.pdf');
try {
  const pdfParse = new PDFParse(buffer);
  const result = await pdfParse.getText();
  console.log('✅ SUCCESS: PDF parsing works!');
  console.log('Text length:', result.text.length);
  console.log('Pages:', result.numPages);
  console.log('\nFirst 500 characters of extracted text:');
  console.log(result.text.slice(0, 500));
} catch (err) {
  console.error('❌ FAILED:', err.message);
  console.error(err.stack);
}
