// PDF.js runs in the visitor's browser. Nothing leaves the browser during extraction.
import * as pdfjs from './vendor/pdf.min.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href;
export async function readPDF(file){
 if(!file || file.size>12*1024*1024)throw Error('Choose a PDF smaller than 12 MB.');
 const data=new Uint8Array(await file.arrayBuffer());
 if(new TextDecoder().decode(data.slice(0,5))!=='%PDF-')throw Error('This file is not a valid PDF.');
 const loading=pdfjs.getDocument({data,isEvalSupported:false,enableXfa:false,cMapUrl:new URL("./vendor/cmaps/",import.meta.url).href,cMapPacked:true,standardFontDataUrl:new URL("./vendor/standard_fonts/",import.meta.url).href,wasmUrl:new URL("./vendor/wasm/",import.meta.url).href,iccUrl:new URL("./vendor/iccs/",import.meta.url).href});
 let doc;
 try{
  doc=await loading.promise;
  if(doc.numPages>80)throw Error('Maximum 80 pages per document.');
  const pages=[];
  for(let page=1;page<=doc.numPages;page++){
   const p=await doc.getPage(page);const content=await p.getTextContent();
   // Preserve line boundaries using vertical position and explicit end-of-line flags.
   let lines=[],line='',lastY=null,lastEnd=null;
   for(const item of content.items){
    if(typeof item.str!=='string')continue;
    const x=item.transform?.[4]??0,y=item.transform?.[5]??0;
    if(lastY!==null&&Math.abs(y-lastY)>Math.max(3,Math.abs(item.height||10)*.5)){if(line.trim())lines.push(line.trim());line='';lastEnd=null;}
    if(line&&lastEnd!==null&&x-lastEnd>Math.max(24,(item.height||10)*2.5))line+='   ';
    else if(line&&!line.endsWith(' ')&&item.str&&!item.str.startsWith(' '))line+=' ';
    line+=item.str;lastY=y;lastEnd=x+(item.width||0);
    if(item.hasEOL){if(line.trim())lines.push(line.trim());line='';lastY=null;lastEnd=null;}
   }
   if(line.trim())lines.push(line.trim());
   pages.push({page,text:lines.join('\n')});p.cleanup();
  }
  return {name:file.name,pages};
 }finally{if(doc)await doc.destroy();else await loading.destroy();}
}
