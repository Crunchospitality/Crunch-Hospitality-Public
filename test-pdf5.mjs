import { PDFParse } from 'pdf-parse';
import fs from 'fs';

const buffer = fs.readFileSync('attached_assets/AVA+CG_Dinner+Menu+Phase+1_102125_1763677119379.pdf');
try {
  const pdfParse = new PDFParse(buffer);
  console.log('PDFParse instance methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(pdfParse)));
  console.log('PDFParse instance properties:', Object.keys(pdfParse));
  
  // Try using it directly
  const data = await pdfParse.text();
  console.log('✅ SUCCESS with .text()!');
  console.log('Result:', data.slice(0, 500));
} catch (err) {
  console.error('❌ FAILED:', err.message);
}
