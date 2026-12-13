import sharp from 'sharp';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

// Start times in seconds, crop, lines of dialogue. Timed to the Lydia recordings.
const cues = {
  en: [
    [0,'patron','So, Leonardo,','how are you getting on','with the painting?'],
    [4,'lady','I’ve discovered there’s','a word for having','all sorts of interests.'],
    [8.05,'lady','Multipotentiality.'],
    [10,'smile','What a relief.'],
    [11.55,'smile','I thought I was just','a bit scatterbrained.'],
    [14,'judge','It’s interesting how','a character flaw becomes','an intellectual trait'],
    [17.6,'judge','the moment you give it','a name with academic','pretensions.'],
    [21.05,'lady','But why must we turn','every passing interest','into a skill,'],
    [24.8,'clay','every hobby into','a test of our ability'],
    [27.32,'judge','and every pleasure','into a potential','source of income?'],
    [30.4,'smile','Apparently, hedonism','becomes socially acceptable'],
    [33.35,'smile','if it can be monetised.'],
    [35.2,'leo','There’s a little experiment','for you at the end','of the article.'],
    [38,'lady','Multipotentiality','and My Right','to Get Bored'],
  ],
  ro: [
    [0,'lady','Când a expirat','dreptul la explorare?'],
    [2.5,'judge','Luați un om împrăștiat.'],
    [4.32,'judge','Adăugați-i notorietate.'],
    [6.05,'judge','Reevaluați-l.'],
    [7.5,'patron','Luați un diletant.'],
    [8.96,'patron','Adăugați-i','succes financiar.'],
    [11.05,'patron','Reevaluați-l.'],
    [12.5,'leo','Luați un spirit','renascentist.'],
    [14.95,'leo','Eliminați-i notorietatea,','recunoașterea socială'],
    [18.05,'portrait','și câteva secole','de posteritate.'],
    [20.9,'portrait','Mutați-l într-o garsonieră','din București.'],
    [23.38,'leo','Cum îl numiți acum?'],
    [24.8,'lady','Vă rog să păstrați','răspunsurile.'],
    [26.9,'notes','Când mă reapuc de','statistică, le prelucrez.'],
    [30.32,'clay','Momentan m-am apucat','de sculptură.'],
    [33.2,'lady','Multipotențialitatea','și dreptul de','a mă plictisi'],
  ],
};
const shots = {
  lady:[0,202,0,286], smile:[0,225,0,209], clay:[0,151,0,169],
  judge:[0,405,0,284], notes:[0,96,95,191],
  leo:[1,157,0,287], portrait:[1,318,0,280], patron:[1,412,0,287],
};
const backgrounds = new Map();
async function background(shot) {
  if (!backgrounds.has(shot)) {
    const [leonardo,x,y,h] = (tiktok && shot === 'leo') ? [1,158,48,236]
      : (tiktok && shot === 'portrait') ? [1,330,38,243] : shots[shot];
    const height = Math.min(941-Math.round(y*941/287), Math.round(h*941/287));
    const width = Math.round(height*9/16);
    const left = Math.min(1672-width, Math.max(0, Math.round(x*1672/510-width/2)));
    const source = 'public/cms/multipotentiality'+(leonardo ? '-leonardo' : '')+'.png';
    const crop = await sharp(source).extract({left,top:Math.round(y*941/287),width,height})
      .resize(1080,1920).extend({top:170,extendWith:'mirror'}).png().toBuffer();
    backgrounds.set(shot,await sharp(crop).extract({left:0,top:0,width:1080,height:1920}).png().toBuffer());
  }
  return backgrounds.get(shot);
}
const tiktok = process.argv.includes('--tiktok');
const gold='#f5cb86';
const paper='#fff7e6';
function label(text,y,size,colour,style='') {
  return '<text x="519" y="'+y+'" text-anchor="middle" font-family="Georgia, serif" font-size="'+size+'" fill="'+colour+'" '+style+'>'+text+'</text>';
}
function lettering(lines,ro,end) {
  const size=Math.min(end?79:68, Math.floor(1570/Math.max(...lines.map(s=>s.length))));
  return Buffer.from(`<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="shade" x2="0%" y2="100%">
      <stop stop-color="#081414" stop-opacity="1"/><stop offset=".09" stop-color="#081414" stop-opacity=".99"/><stop offset=".21" stop-color="#081414" stop-opacity=".03"/>
      <stop offset=".43" stop-color="#081414" stop-opacity="0"/><stop offset=".62" stop-color="#081414" stop-opacity=".91"/>
      <stop offset=".78" stop-color="#081414"/></linearGradient></defs>
    <rect width="1080" height="1920" fill="url(#shade)"/>
    ${label(ro?'Realitate alternativă':'Alternative Reality',175,53,paper,'font-style="italic"')}
    <path d="M271 1110H483 M555 1110H767 M510 1110L519 1101L528 1110L519 1119Z" fill="${gold}" stroke="${gold}" stroke-width="2"/>
    ${label(end?(ro?'CITEȘTE ARTICOLUL':'READ THE ARTICLE'):'LADY SOTTILE',1187,30,gold,'letter-spacing="7"')}
    ${lines.map((l,i)=>label(l,1370+(i-(lines.length-1)/2)*88,size,i===lines.length-1?gold:paper,i===lines.length-1?'font-style="italic"':'')).join('')}
    ${label('realitybysottile.com',1585,end?51:37,paper)}
  </svg>`);
}
async function tiktokFrame(shot,lines,ro,end) {
  const title = end ? (ro ? 'CITEȘTE SAU ASCULTĂ' : 'READ OR LISTEN') : 'LADY SOTTILE';
  const base = Buffer.from(`<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="wash" x2="0%" y2="100%">
      <stop stop-color="#081718" stop-opacity="1"/><stop offset=".09" stop-color="#081718"/>
      <stop offset=".19" stop-color="#081718" stop-opacity="0"/>
      <stop offset=".37" stop-color="#081718" stop-opacity="0"/>
      <stop offset=".55" stop-color="#081718" stop-opacity=".96"/>
      <stop offset=".77" stop-color="#081718"/></linearGradient></defs>
    <rect width="1080" height="1920" fill="url(#wash)"/>
    <path d="M75 998H142 M161 989L170 998L161 1007L152 998Z" stroke="${gold}" fill="${gold}" stroke-width="3"/>
    <text x="195" y="1010" fill="${gold}" font-family="Arial" font-size="32" letter-spacing="6">${title}</text>
    <path d="M76 1390H882" stroke="#516060" stroke-width="3"/>
    <text x="76" y="1460" font-family="Georgia" font-size="${end?52:39}" fill="${end?gold:paper}">realitybysottile.com</text>
  </svg>`);
  const layers=[{input:base}];
  for (const [j,line] of lines.entries()) {
    const accent=j===lines.length-1;
    const svg=Buffer.from(`<svg width="2400" height="180" xmlns="http://www.w3.org/2000/svg">
      <text x="10" y="127" font-family="Georgia" font-size="104" font-style="${accent?'italic':'normal'}" fill="${accent?gold:paper}">${line}</text></svg>`);
    const glyphs=await sharp(svg).trim().png().toBuffer({resolveWithObject:true});
    const width=Math.min(805,Math.round(glyphs.info.width*(lines.length===1 ? .94 : .77)));
    const input=await sharp(glyphs.data).resize(width).png().toBuffer({resolveWithObject:true});
    layers.push({input:input.data,left:76,top:Math.round(1200+(j-(lines.length-1)/2)*100-input.info.height/2)});
  }
  return sharp(await background(shot)).composite(layers);
}
mkdirSync('videos',{recursive:true});
for (const [lang,rows] of Object.entries(cues)) {
  const dir=mkdtempSync(join(tmpdir(),'sottile-'));
  const name=tiktok ? 'videos/multipotentiality-tiktok-'+lang : 'videos/multipotentiality-'+(lang==='ro'?'instagram-ro':'facebook-en');
  const playlist=[];
  try {
    for (const [i,[start,shot,...lines]] of rows.entries()) {
      const end=rows[i+1]?.[0] ?? start+2.6;
      const frame=tiktok ? await tiktokFrame(shot,lines,lang==='ro',i===rows.length-1)
        : sharp(await background(shot)).composite([{input:lettering(lines,lang==='ro',i===rows.length-1)}]);
      await frame.png().toFile(join(dir,i+'.png'));
      playlist.push("file '"+i+".png'",'duration '+(end-start));
    }
    playlist.push("file '"+(rows.length-1)+".png'");
    writeFileSync(join(dir,'frames.txt'),playlist.join('\n'));
    const duration=rows.at(-1)[0]+2.6;
    const video=tiktok ? ['-filter_complex',
      `[0:v]fps=30,format=yuv420p[base];color=c=0xf5cb86:s=806x4:r=30:d=${duration}[bar];[base][bar]overlay=x='-730+806*t/${duration}':y=1388:shortest=1,drawbox=x=0:y=1388:w=76:h=4:c=0x081718:t=fill,fade=t=out:st=${duration-.3}:d=0.3[v]`,
      '-map','[v]','-map','1:a'] : ['-vf','fps=30,format=yuv420p'];
    execFileSync(process.env.FFMPEG || 'ffmpeg',['-v','error','-y','-f','concat','-safe','1','-i',join(dir,'frames.txt'),
      '-i','narrations/reel-multipotentiality-'+lang+'.mp3',...video,
      '-af','apad','-t',String(rows.at(-1)[0]+2.6),'-c:v','libx264','-preset','veryfast','-crf','17','-c:a','aac','-b:a','160k',
      '-movflags','+faststart',name+'.mp4'],{stdio:'inherit'});
  } finally { rmSync(dir,{recursive:true}); }
}
