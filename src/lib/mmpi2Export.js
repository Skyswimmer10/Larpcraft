import { deriveMmpi2, mmpi2Sections, exportMmpi2 } from './mmpi2Wizard.js';
export const MMPI2_SECTION_LABELS = {summary:'Personality',why:'Why this pattern',mask:'Public face & inner truth',stress:'Under stress',conflict:'In conflict',relationships:'Relationships',play:'Play notes',arc:'Arc levers',hooks:'Hooks'};
const labels = MMPI2_SECTION_LABELS;
export function downloadMmpi2Json(draft) {
  const blob=new Blob([JSON.stringify(exportMmpi2(draft),null,2)],{type:'application/json'}), url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=`${draft.title.trim()||'character'}-mmpi2.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function downloadMmpi2Pdf(draft,compact=false) {
  const {jsPDF}=await import('jspdf'), doc=new jsPDF(), profile=deriveMmpi2(draft), sections={...mmpi2Sections(draft,profile),...draft.sections};
  let y=18;
  const write=(text,size=10,bold=false)=>{
    doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);
    // The built-in PDF font is Latin-1; keep punctuation portable.
    const lines=doc.splitTextToSize(String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[—–]/g,'-').replace(/[“”]/g,'"').replace(/[’]/g,"'").replace(/[^\x20-\x7E\n\xA0-\xFF]/g,''),174);
    for (const line of lines) { if (y>277) {doc.addPage();y=18;} doc.text(line,18,y);y+=size*.46; } y+=3;
  };
  write(draft.title||'Character',18,true);if(draft.role)write(draft.role,11);
  write(`${profile.code.name} - ${profile.code.code} - ${profile.code.tier}`,11,true);
  if (!compact) {
    const chartY=y+3, chartH=36; doc.setDrawColor(70,90,110);
    SCALES.forEach((s,i)=>{const x=20+i*18,cy=chartY+(100-profile.clinical[s.key])/70*chartH,py=chartY+(100-profile.publicT[s.key])/70*chartH;doc.setTextColor(40);doc.setFontSize(8);doc.text(`${s.key} ${s.abbr}`,x,chartY+chartH+5);if(i){const prev=SCALES[i-1];doc.setDrawColor(40,100,150);doc.setLineDashPattern([],0);doc.line(x-18,chartY+(100-profile.clinical[prev.key])/70*chartH,x,cy);doc.setDrawColor(150,110,50);doc.setLineDashPattern([1,1],0);doc.line(x-18,chartY+(100-profile.publicT[prev.key])/70*chartH,x,py);}});
    doc.setLineDashPattern([],0);y=chartY+chartH+13;write('Solid: inner self. Dashed: public face.',8);
  }
  const order=compact?['summary','mask','stress','relationships','play']:Object.keys(labels);
  for (const k of order) if (sections[k]) {write(labels[k],11,true);write(sections[k],compact?9:10);}
  if (!compact&&draft.legacySummary){write('Earlier character notes',11,true);write(draft.legacySummary);}
  write('Fictional character writing tool. Invented scores; no clinical validity.',8);
  doc.save(`${draft.title.trim()||'character'}-${compact?'larp-card':'mmpi2'}.pdf`);
}
