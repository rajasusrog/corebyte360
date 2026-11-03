const ascii=s=>String(s).replace(/₹/g,'INR ').normalize('NFKD').replace(/[^\x20-\x7E]/g,' ').replace(/\s+/g,' ').trim();
export function makePdf(lines){
 const wrapped=lines.flatMap(line=>{const text=ascii(line);return text.match(/.{1,88}(?:\s|$)|.{1,88}/g)?.map(s=>s.trim())||[''];});
 const pages=[];for(let i=0;i<wrapped.length;i+=50)pages.push(wrapped.slice(i,i+50));if(!pages.length)pages.push([]);
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const kids=[];
 for(const page of pages){const pageId=objects.length+1,streamId=pageId+1;kids.push(`${pageId} 0 R`);const commands='BT\n/F1 10 Tf\n45 795 Td\n14 TL\n'+page.map((line,i)=>`${i?'T*\n':''}(${line.replace(/([\\()])/g,'\\$1')}) Tj`).join('\n')+'\nET';objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${streamId} 0 R >>`,`<< /Length ${commands.length} >>\nstream\n${commands}\nendstream`);}
 objects[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`;
 let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;});const start=pdf.length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>`${String(n).padStart(10,'0')} 00000 n \n`).join('')+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
 return pdf;
}
export function downloadPdf(name,lines){const blob=new Blob([makePdf(lines)],{type:'application/pdf'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name.replace(/[^a-z0-9_-]/gi,'-')+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function quoteLines(quote){return ['COREBYTE360','QUOTATION '+quote.id,'Version '+quote.version+' | Status: '+quote.status,'Valid until: '+quote.valid_until,'',...quote.lines.map(line=>`${line.qty} x ${line.name} | INR ${Number(line.price).toFixed(2)} each`),'','Shipping: INR '+Number(quote.shipping).toFixed(2),'Total: INR '+Number(quote.total).toFixed(2),'',quote.terms||'Final availability and fulfilment require confirmation.','Acceptance records your approval. Payment and order confirmation are separate.','This quotation is not a GST tax invoice.'];}
