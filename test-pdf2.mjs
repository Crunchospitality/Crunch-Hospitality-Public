import pdfParse from 'pdf-parse/node';
import fs from 'fs';

const buffer = fs.readFileSync('attached_assets/AVA+CG_Dinner+Menu+Phase+1_102125_1763677119379.pdf');
try {
  const data = await pdfParse(buffer);
  console.log('✅ SUCCESS: PDF parsing works!');
  console.log('Text length:', data.text.length);
  console.log('First 300 chars:', data.text.slice(0, 300));
} catch (err) {
  console.error('❌ FAILED:', err.message);
}
