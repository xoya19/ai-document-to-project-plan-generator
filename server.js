// Express backend for local development; the same analysis core powers the live demo.
const express = require('express');
const multer = require('multer');
const { PDFParse } = require('pdf-parse');
const path = require('node:path');
require('dotenv').config({quiet:true});
const app = express();
const PORT = process.env.PORT || 5000;
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:12*1024*1024,files:2}});
app.use(express.json({limit:'1mb'}));
app.use(express.static(path.join(__dirname,'docs')));
app.get('/api/health', (_req,res)=>res.json({status:'Server is running perfectly!'}));
async function extract(file){
 if(!file)throw Object.assign(Error('Select a PDF.'),{status:400});
 if(file.buffer.subarray(0,5).toString()!=='%PDF-')throw Object.assign(Error('Invalid PDF.'),{status:400});
 const parser=new PDFParse({data:file.buffer});
 try{
  const info=await parser.getInfo();
  if(info.total>80)throw Object.assign(Error('Maximum 80 pages.'),{status:400});
  const result=await parser.getText();
  return {name:file.originalname,pages:result.pages.map(p=>({page:p.num,text:p.text})),totalPages:result.total};
 }finally{await parser.destroy();}
}
app.post('/api/upload',upload.single('file'),async(req,res,next)=>{try{const d=await extract(req.file);res.json(d);}catch(e){next(e);}});
app.post('/api/analyze',upload.fields([{name:'file',maxCount:1},{name:'revision',maxCount:1}]),async(req,res,next)=>{
 try{
  const {analyzeRules,comparePlans}=await import('./docs/core.mjs');
  const d=await extract(req.files?.file?.[0]);
  const original=analyzeRules(d.pages,d.name);
  const r=req.files?.revision?.[0]?await extract(req.files.revision[0]):null;
  const revised=r?analyzeRules(r.pages,r.name):null;
  res.json({original,revised,changes:revised?comparePlans(original,revised):[]});
 }catch(e){next(e);}
});
app.use((err,_req,res,_next)=>{const code=err instanceof multer.MulterError?400:(err.status||422);res.status(code).json({error:err instanceof multer.MulterError?'Upload exceeds limits.':code===400?err.message:'Unable to read PDF. Check whether it is valid, encrypted or damaged.'});});
if(require.main===module)app.listen(PORT,()=>console.log('Document to Project Plan Generator running at http://localhost:'+PORT));
module.exports={app,extract};
