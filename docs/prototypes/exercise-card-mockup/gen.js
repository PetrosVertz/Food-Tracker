const fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'../../..')+'/',S=process.argv[2]||__dirname;
const proto=fs.readFileSync(R+'docs/prototypes/17-exercise-card-settings.html','utf8');
const css=['base','glass','motion','layout','workout','theme'].map(f=>fs.readFileSync(R+'css/'+f+'.css','utf8')).join('\n');
const pStyle=proto.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/#stage/g,'#sesBody');
const defs=proto.slice(proto.indexOf('// key = the key'),proto.indexOf('function toggle'));  // CTL, CORE, DEF, EX, state, helpers, icons
const bubbleJs0=proto.slice(proto.indexOf('// ---- tap vs long press'),proto.indexOf("$('tabSet').onclick"));
const bubbleJs=bubbleJs0.replace(/function explain\(el\)\{[\s\S]*?say\(d\.name \+ ': ' \+ d\.why\); \}\n/,'');
const rk=f=>'data:image/svg+xml;base64,'+fs.readFileSync(R+'img/rank/large/'+f+'.svg').toString('base64');
const RANKS={small:{src:rk('bronze-III'),name:'Bronze III',tr:'bronze'},mid:{src:rk('gold-II'),name:'Gold II',tr:'gold'},big:{src:rk('diamond-I'),name:'Diamond I',tr:'diamond'}};
const extraCss=`
html,body{background:var(--t-bg);color:var(--t-text);font-family:var(--font);height:auto!important;min-height:100%;overflow:visible!important}
main{max-width:430px;margin:0 auto;padding-bottom:40px}
.exh{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;margin:2px 0 8px}
.exh h1{margin:0;text-align:center;font-size:var(--fs-title)}
.exback{background:none;border:0;color:var(--t-text);width:44px;height:44px;display:grid;place-items:center;padding:0;cursor:pointer;margin-left:-8px}
.exback:focus-visible{outline:2px solid var(--t-accent);border-radius:10px}
#scopeCar{--pw:calc(50% - 4px);margin:4px 0 6px}
.pcsp{display:none}
.pcrow>button{flex:0 0 calc(50% - 2px)}
.pcrow{scroll-snap-type:none;overflow:hidden}
.pcknob{left:4px;margin-left:0;width:calc(50% - 6px);transition:transform .32s cubic-bezier(.3,.9,.3,1)}
#scopeCar.one .pcknob{transform:translateX(calc(100% + 4px))}
.pcrow>button.on{color:var(--t-mp-text,var(--t-on))}
.themebar{display:flex;gap:6px;justify-content:flex-end;margin:0 0 6px}
.themebar button{border:1px solid var(--t-line);background:var(--t-card);color:var(--t-muted);border-radius:999px;font:inherit;font-size:12px;padding:6px 12px;cursor:pointer}
.themebar button[aria-pressed=true]{color:var(--t-text);border-color:var(--t-accent)}
.cap2{gap:12px;display:flex;justify-content:space-between;align-items:baseline;margin:12px 4px 6px;font-size:var(--fs-label);color:var(--t-muted)}
.cap2 b{white-space:nowrap;font-size:13px;color:var(--t-text);letter-spacing:.04em;text-transform:uppercase}
#ovSession #sesBody{overflow:visible;scroll-snap-type:none;display:block;padding:0}
#sesBody .snum.ctl{cursor:pointer}
.mkdiv{height:1px;background:var(--t-line);margin:12px 0 10px}
.mknote{display:block;margin-top:8px}

#sesBody.sp-on .ctl.off{opacity:.6;filter:grayscale(1)}
[data-k=rank].off::after,[data-k=lbAtt].off::after,[data-k=warnSore].off::after,[data-k=machine].off::after,[data-k=attach].off::after{display:none!important}
#sesBody.sp-on [data-k=rank].off,#sesBody.sp-on [data-k=lbAtt].off,#sesBody.sp-on [data-k=warnSore].off,#sesBody.sp-on [data-k=machine].off,#sesBody.sp-on [data-k=attach].off{opacity:.55;filter:grayscale(1) brightness(.7)}
#sesBody.sp-on .ctl.off::after{content:"";position:absolute;inset:0;left:0;right:0;top:0;height:auto;border:0;border-radius:inherit;transform:none;pointer-events:none;
  background:color-mix(in srgb,var(--t-bg) 45%,transparent)}
#sesBody .setx .sxb.p17w{margin:0 12px;width:auto;height:30px}
.rirp{margin:0;height:24px;border-radius:999px;background:var(--t-card2);border:1px solid var(--t-line);display:flex;align-items:center;gap:6px;padding:0 2px 0 10px;position:relative;cursor:pointer;min-width:0}
.rirp .rl{font-size:11px;line-height:1;font-weight:500;color:var(--t-muted)}
.rtrack{position:relative;flex:1;min-width:0;display:grid;grid-template-columns:repeat(6,1fr);height:20px;touch-action:none;cursor:grab}
.rknob{position:absolute;top:0;bottom:0;left:0;width:calc(100% / 6);border-radius:999px;background:var(--t-accent);transform:translateX(calc(var(--ri,0) * 100%));transition:transform .3s cubic-bezier(.3,1.3,.5,1)}
.rtrack.drag .rknob{transition:none}
.rn{position:relative;z-index:1;border:0;background:none;color:var(--t-text);font:inherit;font-size:11px;line-height:1;font-weight:600;padding:0;pointer-events:none}
.rn.on{color:var(--t-on)}
#sesBody .exinfo.tippill{display:flex;width:fit-content;max-width:100%;margin:4px auto 2px;padding:4px 12px;border-radius:999px;background:color-mix(in srgb,var(--t-accent) 9%,var(--t-card));border:1px solid color-mix(in srgb,var(--t-accent) 28%,transparent);color:var(--t-accent-ink,var(--t-accent));font:inherit;font-size:12px;font-weight:500;cursor:pointer}

#sesBody .setblk{display:grid;grid-template-columns:40px minmax(0,1fr) minmax(0,1fr) 48px;gap:var(--s2);align-items:center;margin:0}
#sesBody .sok,#sesBody .exc.unib .setrow.lmerge .sok,#sesBody .setblk .sok{border-radius:var(--r-input)}
#sesBody .sok.tall svg,#sesBody .exc.unib .setrow.lmerge .sok svg{width:22px;height:22px}
#sesBody .setblk .sxb.p17w{margin:0;width:auto;min-width:0;height:34px;padding:0 2px;display:flex;align-items:center;justify-content:space-between;gap:0}
#sesBody .gymsbox button{flex:0 0 28px;display:grid;place-items:center;opacity:1;color:var(--t-text);font-size:0;line-height:0}
#sesBody .gymsbox button svg{display:block}
#sesBody .setrow.done .gymsbox button{color:var(--t-done)}

#sesBody .hn .pl{display:inline-flex;align-items:baseline;justify-content:center;gap:6px;min-width:0;flex:1;overflow:hidden}
#sesBody .hn .pl .pt{font-size:10.5px;letter-spacing:-.1px;line-height:1.1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sesBody .setblk .snum,#sesBody .pair .snum{justify-self:start}
#sesBody .setblk,#sesBody .exc.unib .setrow,#sesBody .exc.unib .sethead{grid-template-columns:30px minmax(0,1fr) minmax(0,1fr) 48px!important}
#sesBody .gymsbox input:not(:placeholder-shown){color:var(--t-accent-ink,var(--t-accent))}
#sesBody .setrow.done .gymsbox input{color:var(--t-done)}
#sesBody .exc .sethead span:first-child{justify-self:start;width:30px;text-align:center}
#sesBody .tippill{z-index:0}
#sesBody .exsub{position:relative;z-index:1}
#sesBody .setblk{position:relative}

#sesBody .setblk .gymsbox{position:relative;z-index:2}
#sesBody .setblk .hn{z-index:1}
#sesBody .setblk{row-gap:0!important}
#sesBody .setblk .sxb.p17w.hn,#sesBody .setblk .rirp{margin-top:8px;align-self:start}
#sesBody .setblk .rirp.chip{overflow:hidden;white-space:nowrap}
#sesBody .setblk .rirp.chip .rl{font-size:10.5px}
#sesBody .rirp .rv.z{color:var(--t-muted)}
#sesBody .rirp .rv{position:absolute;right:9px;top:50%;margin-top:-7px;line-height:14px;font-size:11px;font-style:italic;color:var(--t-accent-ink,var(--t-accent));pointer-events:none}
.rirbadge{position:absolute;grid-column:3;grid-row:1;right:0;bottom:0;transform:translateY(10px);z-index:3;display:flex;align-items:center;justify-content:center;gap:4px;width:56px;height:20px;border-radius:999px;background:var(--t-card2);border:1px solid var(--t-line);font-size:10.5px;color:var(--t-muted);pointer-events:none}
.rirbadge b{font-size:11px;font-style:italic;color:var(--t-accent-ink,var(--t-accent))}
#sesBody .hn:not(.off)::after{display:none}
#sesBody .hn .pm{position:relative;z-index:2;flex:none;width:18px;height:100%;display:grid;place-items:center;font-style:normal;font-size:0;line-height:0;color:var(--t-text);opacity:1;cursor:pointer}
#sesBody .hn .pm svg{display:block}
#sesBody .setrow.done .hn .pm{color:var(--t-done)}
#sesBody .hn .pl{font-size:10.5px;letter-spacing:-.1px;font-weight:var(--w-med);color:var(--t-muted);white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
#sesBody .hn .pl b{font-size:11.5px;font-style:italic}
#sesBody .setblk>*{min-width:0}
#sesBody .setblk .sok{width:100%;height:auto;min-height:38px;align-self:stretch;margin:0}
.sxb b{color:var(--t-muted)}
#sesBody .sxb b.nz{color:var(--t-accent-ink,var(--t-accent))}
.ctrls .p17seg button{font-size:11.5px;padding:6px 10px}
.mksec{margin-top:10px}
.kgpill{display:flex;align-items:center;gap:6px;margin-top:8px;min-height:36px;border-radius:999px;border:1px solid var(--t-line);background:var(--t-card2);padding:3px 4px 3px 14px;color:var(--t-text)}
.kgt{display:inline-flex;align-items:center;gap:6px;flex:none}
.kgt svg{color:var(--t-muted);flex:none}
.kgt b{font-size:13px;font-weight:600;white-space:nowrap}
.kgseg{position:relative;display:grid;grid-template-columns:repeat(5,1fr);flex:1;min-width:0;touch-action:none;cursor:grab}
.kgknob{position:absolute;top:1px;bottom:1px;left:0;width:20%;border-radius:999px;background:var(--t-accent);transform:translateX(calc(var(--ki,0) * 100%));transition:transform .3s cubic-bezier(.3,1.3,.5,1)}
.kgseg.drag .kgknob{transition:none}
.kgo{position:relative;z-index:1;min-width:0;border:0;background:none;color:var(--t-text);font:inherit;font-size:12px;font-weight:600;min-height:28px;padding:0 4px;border-radius:999px;pointer-events:none}
.kgo.on{background:none;color:var(--t-on)}
.kgo:focus-visible{outline:2px solid var(--t-accent);outline-offset:1px}

.mkgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mkgrid .p17chip{padding:6px 10px;font-size:13px;min-width:0;justify-content:flex-start;gap:8px;text-align:left;line-height:1.15}
.mkgrid .p17chip .snum{margin:0;flex:none}
.mkgrid .p17chip>svg{flex:none}
.mkgrid .ml{min-width:0;flex:1}
.mkgrid .setrow{display:contents!important}
.mkgrid .setrow::before,.mkgrid .setrow::after,.mkgrid .p17chip::before,.mkgrid .p17chip::after{display:none!important}
.mkgrid .p17chip .snum::before,.mkgrid .p17chip .snum::after{display:none!important}

.ctrls{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px}
.ctrls .p17seg button{font-size:12px;min-height:34px;padding:6px 12px}
.live-on .mksec{display:none}
#sesBody.live-on .ctl.off{display:none!important}
#sesBody .exc{position:relative;padding-top:10px}
#sesBody .extop{position:absolute;top:9px;left:9px;right:9px;height:50px;margin:0;display:flex;align-items:center;justify-content:space-between;pointer-events:none;z-index:2}
#sesBody .extop>*{pointer-events:auto}
#sesBody .extop .exgear{margin-right:3px}
#sesBody .extop .tierbadge{width:50px;height:50px}
#sesBody .extop .rankic{width:46px;height:46px}
.topmid{display:flex;justify-content:center;align-items:center;gap:6px;height:44px;margin:0 auto}
#sesBody .topmid .attbtn,#sesBody .topmid .sorewarn{margin:0;width:38px;height:38px}
#sesBody .topmid .machbtn{color:var(--t-muted)}
#sesBody .exc .exname{margin-bottom:0;min-width:0;max-width:100%}
#sesBody .tippill.tk-progress{--tc:var(--t-accent)}
#sesBody .tippill.tk-recover{--tc:var(--t-fail,#e5484d)}
#sesBody .tippill.tk-progress,#sesBody .tippill.tk-recover{background:color-mix(in srgb,var(--tc) 10%,var(--t-card));border-color:color-mix(in srgb,var(--tc) 34%,transparent);color:var(--tc)}
#sesBody .tippill.tk-progress{color:var(--t-accent-ink,var(--t-accent))}
#sesBody .tippill.tk-plain{background:var(--t-card2);border-color:var(--t-line);color:var(--t-muted)}

#sesBody .exright{position:absolute;top:9px;right:9px;height:50px;z-index:3;display:flex;flex-direction:row;align-items:center;gap:0}
#sesBody .exright .exgear{margin:0}
#sesBody .exright .attbtn{margin:0;width:42px;height:44px}
#sesBody .exc .exnrow{padding-inline:2px}
#sesBody .extop .exgear{display:none}
.exright .exgear{display:grid}

.exnrow .exname .mq{max-width:100%}
@property --fl{syntax:'<length>';inherits:false;initial-value:0px}
@property --fr{syntax:'<length>';inherits:false;initial-value:22px}
.exnrow .exname .mq.ov{-webkit-mask-image:linear-gradient(90deg,transparent,#000 var(--fl),#000 calc(100% - var(--fr)),transparent);mask-image:linear-gradient(90deg,transparent,#000 var(--fl),#000 calc(100% - var(--fr)),transparent)}
.exnrow{width:100%;padding:0 2px}
#sesBody.sp-on .rtrack{cursor:pointer}
.rtrack.z .rknob{background:var(--t-sel);box-shadow:inset 0 0 0 1px var(--t-line)}
.rtrack.z .rn.on{color:var(--t-text)}
.mksec h2,.mksec>small,.mknote{text-align:center}
.mkgrid .p17chip{justify-content:center;text-align:center}
.mkgrid .ml{flex:0 1 auto;text-align:center}

.p17bubble.sheetb{position:fixed;left:12px;right:12px;top:auto;bottom:calc(14px + env(safe-area-inset-bottom,0px));margin:0 auto;max-width:406px;background:var(--t-sel);border:1px solid var(--t-line);border-radius:20px;padding:14px;display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;align-items:start;transform:translateY(26px);opacity:0;transition:transform .24s cubic-bezier(.3,.9,.3,1),opacity .18s;box-shadow:0 12px 36px rgba(0,0,0,.45);z-index:60}
.p17bubble.sheetb.in{transform:none;opacity:1}
.sheetb .bi{width:48px;height:48px;border-radius:14px;background:var(--t-card);display:grid;place-items:center;overflow:hidden}
.sheetb .bi img{width:40px;height:40px;display:block}
.sheetb .bi svg{display:block}
.sheetb .bi .snum{margin:0;pointer-events:none}
.sheetb .setrow{display:contents!important}
.sheetb .snum::before,.sheetb .snum::after{display:none!important}
.sheetb .bbadge{font-size:12px;font-weight:800;color:var(--t-text);letter-spacing:.02em}
.sheetb .btx b{display:block;font-size:15px;margin-bottom:2px;color:var(--t-text)}
.sheetb .btx span{display:block;font-size:13px;color:var(--t-muted);line-height:1.4}
@media (prefers-reduced-motion:reduce){.p17bubble.sheetb{transition:none}}

.boardbar{display:flex;justify-content:center;margin:2px 0 8px}
.boardbar .p17seg{width:100%}.boardbar .p17seg button{flex:1}
.sesh2{position:static;padding:6px 0 4px;text-align:center}
.sesh2 h2{margin:0;font-size:var(--fs-title);color:var(--t-muted)}
.sesctl{display:flex;gap:10px;align-items:center;margin:0 0 6px}
.muted2{font-size:11.5px;color:var(--t-muted);line-height:1.3}
.addhint{text-align:center;color:var(--t-muted);font-size:13px;margin:8px 0 0}
#sesPane2 .swipetip{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin:6px 0;border:0;color:var(--t-text);font:inherit;font-weight:700;font-size:15px;cursor:pointer;padding:8px}
.dkdots{display:flex;gap:6px;justify-content:center;margin-top:6px}
.dkdots i{width:7px;height:7px;border-radius:50%;background:var(--t-line)}
.dkdots i.on{background:var(--t-accent);width:20px;border-radius:999px}
.sheet .hint{color:var(--t-muted);margin:4px 0 12px}
.sheet h2{margin:0 0 4px}
.swlist{display:grid;gap:8px;margin:8px 0}
.swrow{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid var(--t-line);background:var(--t-card);color:var(--t-text);font:inherit;border-radius:16px;padding:12px 14px;cursor:pointer;width:100%}
.swrow small{color:var(--t-muted)}
.pkh{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pkreg2{margin:8px 0}.pkreg2 button{flex:1}
.pksbox2{display:block;margin-top:10px}.pksbox2 input{width:100%;min-height:46px;border-radius:999px;border:1px solid var(--t-line);background:var(--t-card2);color:var(--t-text);padding:0 18px;font:inherit}
.infobox,.demobox{background:var(--t-card);border:1px solid var(--t-line);border-radius:16px;padding:12px 14px;margin:8px 0}
.demobox{min-height:150px;display:grid;place-items:center;color:var(--t-muted)}
.sumgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}
.sumgrid div{background:var(--t-card);border:1px solid var(--t-line);border-radius:16px;padding:12px;text-align:center}
.sumgrid b{display:block;font-size:20px}.sumgrid small{color:var(--t-muted)}
.sesdock{margin-top:6px}
#setTop{position:sticky;top:0;z-index:6;background:color-mix(in srgb,var(--t-bg) 78%,transparent);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding-top:env(safe-area-inset-top,0px);padding-bottom:2px;margin-inline:-16px;padding-inline:16px}
#setTop .pcar{margin-bottom:6px}
.rstrow{display:flex;justify-content:center}.rstrow .p17reset:not([hidden]){margin:2px 0 4px}
.cap3{text-align:center;margin:6px 4px 6px;display:grid;gap:2px}
.cap3 b{font-size:13px;letter-spacing:.07em;text-transform:uppercase;color:var(--t-text)}
.cap3 span{font-size:12.5px;color:var(--t-muted)}

#setTop::after{content:'';position:absolute;left:0;right:0;top:100%;height:18px;pointer-events:none;background:linear-gradient(color-mix(in srgb,var(--t-bg) 70%,transparent),transparent);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
#sesBody .setrow .snum .sd{font-style:normal;font-size:inherit;font-weight:800;color:var(--t-accent-ink,var(--t-accent));margin-left:1px}
#sesBody .setrow.done .snum .sd{color:inherit}
#sesPane2 .dkrow1 .wclock{padding-left:0}
#sesPane2 .sesdock .segbox{border-radius:11px}
.slf{display:block;position:sticky;height:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .2s}
.slf::before{content:'';position:absolute;left:-2px;right:-2px;height:20px;-webkit-backdrop-filter:blur(1px);backdrop-filter:blur(1px)}
.slf.top{top:0;z-index:5;margin-bottom:-8px}
/* no Set / Kg / Reps header any more: the units sit inside the boxes, only the top blur remains */
#sesBody .gymsbox .fld{flex:1;min-width:0;display:flex;align-items:baseline;justify-content:center;gap:4px}
#sesBody .gymsbox .fld input{flex:none!important;width:auto!important;field-sizing:content;min-width:1ch;height:auto;text-align:center}
#sesBody .setrow.done .gymsbox .un{color:var(--t-done);opacity:.65}
#sesBody .gymsbox .un{font-style:normal;font-size:12px;font-weight:600;color:var(--t-muted);line-height:1}
.slf.top::before{top:0;background:linear-gradient(color-mix(in srgb,var(--t-card) 82%,transparent),transparent);-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
.slf.bot{bottom:0;margin-top:-8px}
.slf.bot::before{bottom:0;background:linear-gradient(transparent,color-mix(in srgb,var(--t-card) 82%,transparent));-webkit-mask-image:linear-gradient(transparent,#000);mask-image:linear-gradient(transparent,#000)}
.setlist.st .slf.top,.setlist.sb .slf.bot{opacity:1}
@property --ft{syntax:'<length>';inherits:true;initial-value:0px}
@property --fb{syntax:'<length>';inherits:true;initial-value:0px}
/* the top and bottom fades are the .slf strips (gradient + tiny blur); the Set / Kg / Reps header sticks above them */
.attlist{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.attlist button{border:1px solid var(--t-line);background:var(--t-card2);color:var(--t-text);font:inherit;font-size:14px;font-weight:600;border-radius:999px;min-height:40px;padding:0 16px;cursor:pointer}
.attlist button.on{background:var(--t-accent);border-color:var(--t-accent);color:var(--t-on);font-weight:800}
@media (prefers-reduced-motion:reduce){.slf{transition:none}}
.democtl{margin-top:22px;border:1px dashed var(--t-line);border-radius:16px;padding:8px 12px;color:var(--t-muted)}
.democtl summary{cursor:pointer;font-size:12.5px;font-weight:600}
.democtl .ctrls{margin-top:10px}

#ovSession #sesBody>.addexbig{visibility:visible!important}
body.bs #sesStage{display:flex;flex-direction:column;height:calc(100dvh - 118px);min-height:560px;max-height:780px}
body.bs #ovSession{flex:1 1 auto;min-height:0;display:flex}
body.bs #ovSession #sesBody{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;justify-content:center;overflow:visible;padding:0;scroll-snap-type:none}
body.bs #ovSession #sesBody>.exc{flex:0 1 auto;min-height:0;max-height:100%;display:flex;flex-direction:column;margin:0}
body.bs #ovSession #sesBody>.exc>.setlist{flex:0 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;margin-inline:-2px;padding-inline:2px}
body.bs #sesPane2{flex:0 0 auto}
body.bs #sesBody .rbk{border-radius:20px}
#sesBody .rbk .sgo,#sesBody .rbt .sgo{fill:var(--t-rest)}
#sesPane2 .sesdock{margin-inline:-8px;box-shadow:0 -12px 22px -14px color-mix(in srgb,var(--t-accent) 30%,transparent),0 8px 24px rgba(0,0,0,.28)}
.pkfull{position:fixed;inset:0;z-index:40;background:var(--t-bg);display:flex;flex-direction:column;padding:calc(8px + env(safe-area-inset-top)) max(16px,env(safe-area-inset-left)) calc(12px + env(safe-area-inset-bottom));will-change:transform}
.pkfull>*{max-width:430px;width:100%;margin-inline:auto}
.pkhead{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;touch-action:none;cursor:grab;padding-bottom:6px}
.pkhead h2{margin:0;text-align:center;font-size:var(--fs-title)}
.mpback2{background:none;border:0;color:var(--t-text);width:44px;height:44px;display:grid;place-items:center;padding:0;cursor:pointer;margin-left:-8px}
.pkbody{flex:1;min-height:0;overflow-y:auto}

@media (prefers-reduced-motion:reduce){.pcknob,.rknob,.kgknob{transition:none}}
`;
const grab=(f,re,endRe)=>{const L=fs.readFileSync(R+f,'utf8').split('\n');const s=L.findIndex(l=>re.test(l));if(s<0)throw new Error('grab '+re);let e=s;if(endRe){e=L.findIndex((l,i)=>i>=s&&endRe.test(l));}return L.slice(s,e+1).join('\n')};
const PORT0=[grab('js/ui.js',/^const SEGP/,/^function setDigits/),grab('js/gym.js',/^const clk =/),grab('js/gym.js',/^const hourglass/,/;\s*$/),grab('js/gym.js',/^function restBracket/,/^}/),grab('js/gym.js',/^function restFit/,/^}/),grab('js/wire/10-workout.js',/^function restLoop/,/^  requestAnimationFrame\(restLoop\); }/),grab('js/wire/10-workout.js',/^function restKick/)].join('\n');
const PORT=PORT0.replace('const r = 12, a = 1.5','const r = 18.5, a = 1.5');
const LIVE=fs.readFileSync(__dirname+'/live.js','utf8')+fs.readFileSync(__dirname+'/session.js','utf8').split('${PORT}').join(PORT);
const js=`
'use strict';
${defs.replace(/(\n  uniBoth:)/,"\n  attach:   { name: 'Attachment', why: 'Pick the handle or bar you use on this exercise (rope, V-bar, straight bar and so on) so the app remembers it. Switching it off hides it on every exercise.', own: false },\n  machine:  { name: 'Machine Position', why: 'Shows the seat and lever positions you saved for this machine, so you set it up the same way each time. Switching it off hides it on every exercise.', own: false },\n  mkFD:     { name: 'Failure Drop Set', why: 'Lets you mark a drop set that is taken to failure.', own: true },$1").replace(/let S = \{ g: \{\}, own: \{\} \}[\s\S]*?const save = [^\n]*\n/,'let S = { g: {}, own: {} }, scope = \'all\', ex = \'bench\';\nconst save = () => {};\n')}
const toggle = k => { const id = curId();
  if(CTL[k].own && scope === 'one'){ const o = S.own[ex] || (S.own[ex] = {}); o[k] = !isOn(k, id); } else S.g[k] = !isOn(k, id);
  buzz(); draw(); const f = document.querySelector('#stage [data-k="' + k + '"]'); if(f) f.focus({ preventScroll: true });
  say(CTL[k].name + (isOn(k, id) ? ' is on.' : ' is off. It is hidden in the workout.') + (scope === 'one' && !CTL[k].own ? ' This one applies to all exercises.' : '')); };
const pmI = plus => '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">' + (plus ? '<path d="M12 5v14M5 12h14"/>' : '<path d="M5 12h14"/>') + '</svg>';
const RANKS = ${JSON.stringify(RANKS)}; let RK = 'big';
let RIR = 0, DONE1 = false; const SIT = { att: true, sore: true, mach: true, attach: true }; let TIPK = 'progress'; const TIPTXT = { progress: 'Ready to go up: try 62.5 kg for 8 reps', recover: 'Chest is sore. Go lighter: 55 kg for 8 reps', plain: 'Try 60 kg for 8 reps' }, TIPN = { progress: 'Tip: Progress', recover: 'Tip: Recover', plain: 'Tip: Plain' }; const CNT = { half: 0, neg: 0 };
EX.long = { n: 'Incline Dumbbell Fly With Neutral Grip', m: 'Chest', e: 'Dumbbell' };
const mqHtml = (inner, cls) => '<span class="mq' + (cls ? ' ' + cls : '') + '"><span class="mqi">' + inner + '</span></span>';
const MQ = { anim: new WeakMap() };
function mqFit(el){ const a = MQ.anim.get(el); if(a){ a.cancel(); MQ.anim.delete(el); }
  const i = el.firstElementChild; if(!i || !el.clientWidth) return;
  const dd = Math.ceil(i.scrollWidth - el.clientWidth); el.classList.toggle('ov', dd > 2);
  if(dd <= 2 || matchMedia('(prefers-reduced-motion: reduce)').matches || !i.animate) return;
  const move = Math.max(3000, dd / 22 * 1000), T = 2000 + move + 1500 + 900;
  const a1 = i.animate([{ transform: 'translateX(0)', offset: 0 }, { transform: 'translateX(0)', offset: 2000 / T, easing: 'ease-in-out' },
    { transform: 'translateX(-' + dd + 'px)', offset: (2000 + move) / T }, { transform: 'translateX(-' + dd + 'px)', offset: (2000 + move + 1500) / T, easing: 'ease-in-out' },
    { transform: 'translateX(0)', offset: 1 }], { duration: T, iterations: Infinity });
  const m = move / T, r = 900 / T, e0 = (2000 + move + 1500) / T, s = 2000 / T, F = 22, k = (fl, fr, o) => ({ '--fl': fl + 'px', '--fr': fr + 'px', offset: o });
  const a2 = el.animate([k(0, F, 0), k(0, F, s), k(F, F, s + m * .08), k(F, F, s + m * .92), k(F, 0, s + m), k(F, 0, e0), k(F, F, e0 + r * .15), k(F, F, 1 - r * .15), k(0, F, 1)], { duration: T, iterations: Infinity });
  MQ.anim.set(el, { cancel(){ a1.cancel(); a2.cancel(); } }); }
function drawCard(){
  const id = curId(), X = EX[ex], on = k => isOn(k, id);
  const c = (k, tag, cls, inner, extra) => \`<\${tag} \${tag === 'button' ? 'type="button" ' : ''}class="ctl \${cls || ''}\${on(k) ? '' : ' off'}" data-k="\${k}" aria-pressed="\${on(k)}" aria-label="\${esc(CTL[k].name)}, \${on(k) ? 'on' : 'off'}"\${extra || ''}>\${inner}</\${tag}>\`;
  const k0 = (k, tag, cls, inner, extra) => \`<\${tag} \${tag === 'button' ? 'type="button" ' : ''}class="core ctl \${cls || ''}" data-core="\${k}" aria-label="\${esc(CORE[k].name)}, always on"\${extra || ''}>\${inner}</\${tag}>\`;
  const UN = { kg: 'Kg', reps: 'Reps' };
  const box = (k, v, ph) => \`<div class="gymsbox core ctl" data-core="\${k}" role="group" aria-label="\${esc(CORE[k].name)}, always on"><button type="button" tabindex="-1" aria-hidden="true">\${pmI(0)}</button><span class="fld"><input value="\${v}" placeholder="\${ph}" size="\${Math.max(1, String(v || ph).length)}" readonly tabindex="-1" aria-hidden="true"><em class="un">\${UN[k] || ''}</em></span><button type="button" tabindex="-1" aria-hidden="true">\${pmI(1)}</button></div>\`;
  const rankImg = '<img class="rankic" src="' + RANKS[RK].src + '" width="46" height="46" alt="' + RANKS[RK].name + '" draggable="false">';
  const mach = ic('<path d="M5 4l2.5 9H15M10.5 13v6M7 19h7M19 6v7M16.8 8.2L19 6l2.2 2.2M16.8 10.8L19 13l2.2-2.2"/>', 20, 2), liveV = view === 'live', attachIc = ic('<path d="M12 2.5V8"/><path d="M6.5 19v-4.5a5.5 5.5 0 0 1 11 0V19z"/>', 20, 2);
  // top right, a column: the gear, then the Machine Position icon, then the Attachment menu icon (each only when it applies in the workout)
  // Machines have positions, cables have attachments; barbell, dumbbell and bodyweight exercises have neither. A machine that takes both (flag both) shows both. They sit in a row to the LEFT of the gear, next to it.
  const eqk = (X.e || '').toLowerCase(), showMach = !liveV || !!X.both || eqk === 'machine', showAtt = !liveV || !!X.both || eqk === 'cable';   // Exercise Settings always shows both icons so the owner can switch them off; the live card follows the equipment rule
  const stack = (showMach && (!liveV || SIT.mach) ? c('machine', 'button', 'attbtn machbtn', mach) : '') + (showAtt && (!liveV || SIT.attach) ? c('attach', 'button', 'attbtn machbtn', attachIc) : '') + k0('gear', 'button', 'exgear', ic(I.gear, 20, 2));
  const top = \`<div class="extop has"><span class="extier">\${c('rank', 'button', 'tierbadge tr-' + RANKS[RK].tr, rankImg)}</span></div><div class="exright">\${stack}</div>\`;
  // the middle of the top row: Attempt, sore-muscle warning, machine position. In the workout only the ones that apply are drawn (a muscle is not always sore, a lift is not always a leaderboard lift, a machine is not always used) and the ones left are centred together.

  const topmid = [(!liveV || SIT.att) && c('lbAtt', 'button', 'attbtn', ic(I.trophy, 20, 2)), (!liveV || SIT.sore) && c('warnSore', 'button', 'sorewarn', ic(I.warn, 20, 2.2))].filter(Boolean).join('');
  const head = \`<div class="exhead"><div class="topmid">\${topmid}</div><span class="exnrow">\${k0('name', 'b', 'exname', mqHtml(esc(X.n)))}</span>
      <div class="exsub"><small class="exmeta"><span>\${X.m}</span> · <span>\${X.e}</span>\${liveV && typeof ATT !== 'undefined' && ATT[ex] ? ' · <span class="attfl">' + esc(ATT[ex]) + '</span>' : ''}</small>
      <div class="expills">\${c('uniPill', 'button', 'pill2 uni', 'L | R')}\${c('formPill', 'button', 'pill2', ic(I.eye, 12, 2.4) + 'Form')}\${c('swapPill', 'button', 'pill2', ic(I.swap, 12, 2.4) + 'Swap')}</div></div></div>\`;
  const info = view === 'live' && anyDone() ? '' : c('tips', 'button', 'exinfo tippill tk-' + TIPK, TIPTXT[TIPK]);
  const numBtn = (k, lbl, col) => c(k, 'div', 'sxb p17w zero hn', '<i class="pm" data-d="-1" data-cnt="' + k + '" role="button" aria-label="Less ' + lbl + '">' + pmI(0) + '</i><span class="pl"><b class="' + (CNT[k] > 0 ? 'nz' : '') + '">' + CNT[k] + '</b><span class="pt">' + lbl + '</span></span><i class="pm" data-d="1" data-cnt="' + k + '" role="button" aria-label="More ' + lbl + '">' + pmI(1) + '</i>', ' role="group" style="grid-column:' + col + ';grid-row:2"');
  const rirPill = c('rir', 'div', 'rirp', '<span class="rl">RIR</span><div class="rtrack' + (RIR === 0 ? ' z' : '') + '" id="rtrack" style="--ri:' + RIR + '"><i class="rknob" id="rknob"></i>' + [0,1,2,3,4,5].map(n => '<button type="button" class="rn' + (n === RIR ? ' on' : '') + '" data-rn="' + n + '" tabindex="-1">' + n + '</button>').join('') + '</div>', ' role="group" style="grid-column:2 / 4;grid-row:var(--rr,3)"');
  const tick = ic(I.tick, 18, 3);
  const row = (lbl, cls, w, r, mk, extra) => \`<div class="setrow \${cls}">\${mk ? c(mk, 'button', 'snum tb', lbl) : \`<button type="button" class="core ctl snum tn" data-core="setno" aria-label="Set Number, always on">\${lbl}</button>\`}\${box('kg', '', w)}\${box('reps', '', r)}\${extra || k0('tick', 'button', 'sok', tick)}</div>\`;
  const merged = on('uniBoth'), both = k0('tick', 'button', 'sok', tick);
  const hn = on('half') || on('neg'), rr = on('rir'), lv = view === 'live', rrRow = lv ? (hn ? 3 : 2) : 3, span = lv ? 1 + (hn ? 1 : 0) + (rr ? 1 : 0) : (rr ? 3 : hn ? 2 : 1);
  const blk = '<div class="setrow setblk t-N' + (lv && DONE1 ? ' done' : '') + '" style="--rr:' + rrRow + '"><button type="button" class="core ctl snum tn" data-core="setno" aria-label="Set Number, always on">1</button>' + box('kg', '', '60') + box('reps', '', '8')
    + k0('tick', 'button', 'sok' + (span > 1 ? ' tall' : ''), tick, ' data-first="1" style="grid-row:1 / span ' + span + ';grid-column:4"') + numBtn('half', 'Half Reps', 2) + numBtn('neg', 'Negatives', 3) + rirPill + '</div>';
  const rows = lv ? liveRows({ c, k0, on, tick }) : blk
    + row('2<i class="sd">L</i>', 't-N pair' + (merged ? ' lmerge' : ''), '22', '10', null, both) + row('2<i class="sd">R</i>', 't-N pair rside' + (merged ? ' rmate' : ''), '22', '10', null, k0('tick', 'button', 'sok', tick));
  const foot = \`<div class="exfoot">\${k0('add', 'button', 'newset', '+ New Set')}\${k0('end', 'button', 'endex2', 'End Exercise')}</div>\`;
  const mkc = (k, tag, cls, label) => c(k, 'button', 'p17chip', '<span class="setrow ' + cls + '" style="display:contents"><span class="snum tb">' + tag + '</span></span><span class="ml">' + label + '</span>');
  $('sesBody').innerHTML = \`<div class="exc open unib">\${top}\${head}\${info}<div class="setlist">\${rows}</div>\${lv ? liveFoot() : foot}</div>\`
    + '<div class="p17sec mksec"><h2>Set Markers</h2><small>Tap a marker to stop offering it when you tap a set number.</small><div class="mkgrid">' + mkc('mkW', 'W', 't-W', 'Warm-Up') + mkc('mkF', 'F', 't-F', 'Failure') + mkc('mkD', 'D', 't-D drop', 'Drop Set') + mkc('mkFD', 'FD', 't-D drop fd', 'Failure Drop Set') + '</div><div class="mkdiv"></div><div class="mkgrid">' + c('sound', 'button', 'p17chip', ic(I.sound, 16, 2) + '<span class=\"ml\">Workout Sounds</span>') + c('uniBoth', 'button', 'p17chip', ic('<path d="M3 12l4 4 6-8"/><path d="M11 16l2 2 8-10"/>', 16, 2.4) + 'Unilateral Set Finishing') + '</div>' + kgRow() + '<small class="mknote">Unilateral Set Finishing combines the two ticks into one that finishes both sides.</small></div>';
  $('sesBody').className = view === 'live' ? 'live-on' : 'sp-on';
  document.querySelectorAll('.tipK').forEach(b => { b.textContent = TIPN[TIPK]; });
  [['xBench', ex === 'bench'], ['xMach', ex === 'chestm'], ['xCable', ex === 'pushdown'], ['xBoth', ex === 'pulldown']].forEach(([i, v]) => $(i).setAttribute('aria-pressed', v));
  [['mMem', MEMON], ['sAtt', SIT.att], ['sSore', SIT.sore], ['sMach', SIT.mach], ['sAttach', SIT.attach], ['rSm', RK === 'small'], ['rMid', RK === 'mid'], ['rBig', RK === 'big'], ['vSet', view === 'set'], ['vLive', view === 'live'], ['nShort', ex === 'bench'], ['nLong', ex === 'long']].forEach(([i, v]) => $(i).setAttribute('aria-pressed', v));
  requestAnimationFrame(() => document.querySelectorAll('#sesBody .mq').forEach(mqFit));
  $('scopeCar').classList.toggle('one', scope === 'one');
  $('cAll').classList.toggle('on', scope === 'all'); $('cOne').classList.toggle('on', scope === 'one');
  $('cAll').setAttribute('aria-selected', scope === 'all'); $('cOne').setAttribute('aria-selected', scope === 'one');
  $('reset').hidden = !(scope === 'one' && hasOwn(ex));
  $('scopeNote').textContent = scope === 'all' ? 'Changes apply to every exercise.' : hasOwn(ex) ? EX[ex].n + ' has its own choices. Rank, Attempt, Suggestion and Sounds always apply to all exercises.' : EX[ex].n + ' follows All Exercises until you change something. Rank, Attempt, Suggestion and Sounds always apply to all.';
}
const stage = $('sesBody'), ctlOf = e => (view === 'live' && e.target.closest('.rtrack, [data-d]')) ? null : e.target.closest('.ctl');
let view = 'set';
${bubbleJs.replace("const stage = $('stage'), ctlOf = e => e.target.closest('.ctl');",'')}
document.querySelectorAll('.tipK').forEach(b => { b.onclick = () => { TIPK = TIPK === 'progress' ? 'recover' : TIPK === 'recover' ? 'plain' : 'progress'; draw(); }; });
[['xBench', 'bench'], ['xMach', 'chestm'], ['xCable', 'pushdown'], ['xBoth', 'pulldown']].forEach(([id, k]) => { $(id).onclick = () => { if(board === 'session') return; ex = k; draw(); }; });
$('sAtt').onclick = () => { SIT.att = !SIT.att; draw(); }; $('sSore').onclick = () => { SIT.sore = !SIT.sore; draw(); }; $('sMach').onclick = () => { SIT.mach = !SIT.mach; draw(); }; $('sAttach').onclick = () => { SIT.attach = !SIT.attach; draw(); };
$('rSm').onclick = () => { RK = 'small'; draw(); }; $('rMid').onclick = () => { RK = 'mid'; draw(); }; $('rBig').onclick = () => { RK = 'big'; draw(); };
$('vSet').onclick = () => { view = 'set'; draw(); }; $('vLive').onclick = () => { view = 'live'; hideBub(); draw(); say('The card as a workout shows it with these choices.'); };
$('nShort').onclick = () => { ex = 'bench'; draw(); }; $('nLong').onclick = () => { ex = 'long'; draw(); };
$('cAll').onclick = () => { scope = 'all'; draw(); };
$('cOne').onclick = () => { scope = 'one'; draw(); };
$('reset').onclick = () => { delete S.own[ex]; buzz(); draw(); say(EX[ex].n + ' follows All Exercises again.'); };
$('thD').onclick = () => { document.documentElement.setAttribute('data-theme','dark'); $('thD').setAttribute('aria-pressed',true); $('thL').setAttribute('aria-pressed',false); };
$('thL').onclick = () => { document.documentElement.setAttribute('data-theme','light'); $('thL').setAttribute('aria-pressed',true); $('thD').setAttribute('aria-pressed',false); };

${LIVE}
draw();
`;
const out=`<title>Exercise Settings Mockup</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,700;0,800;1,700;1,800&display=swap">
<style>${css}</style>
<style>${pStyle}</style>
<style>${extraCss}</style>
<script>document.documentElement.setAttribute('data-theme','dark')</script>
<main>
  <div class="boardbar"><div class="p17seg" role="group" aria-label="Board"><button id="bSettings" type="button" aria-pressed="true">Exercise Settings</button><button id="bSession" type="button" aria-pressed="false">Live Workout</button></div></div>
  <div class="themebar"><button id="thD" type="button" aria-pressed="true">Dark</button><button id="thL" type="button" aria-pressed="false">Light</button></div>
  <div id="setTop">
  <div class="exh"><button class="exback" type="button" aria-label="Back"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><h1>Exercise Settings</h1><span></span></div>
  <div class="pcar" id="scopeCar" role="tablist" aria-label="Apply to"><span class="pcknob" aria-hidden="true"></span><div class="pcrow">
    <button type="button" role="tab" id="cAll" class="on" aria-selected="true"><span class="pcf"><b>All Exercises</b></span></button>
    <button type="button" role="tab" id="cOne" aria-selected="false"><span class="pcf"><b>This Exercise Only</b></span></button></div></div>
  </div>
  <div id="setPane">
  <span id="scopeNote" hidden></span><div class="rstrow"><button class="p17reset" id="reset" type="button" hidden>Use All Exercises</button></div>
  <div class="cap3"><b>Live Preview</b><span>Tap an item to turn it off. Hold to see what it does.</span></div>
  </div>
  <div id="sesStage"><div id="sesPane" hidden><div class="seshead3 sesh2"><h2 id="sesName">Push</h2></div><div class="sesctl"><button id="restLen" type="button" class="p17reset">Rest: 20 s</button><button class="p17reset tipK" type="button">Tip: Progress</button><button id="clkJump" type="button" class="p17reset">Clock: Jump To 59:50</button><span class="muted2">Rest length for the demo. Tick a set to start the rest timer.</span></div></div>
  <div id="ovSession"><div id="sesBody" class="sp-on"></div></div>
  <div id="sesPane2" hidden><button class="swipetip" id="sesTip" type="button"><svg class="swarr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><span>Swipe For Next Exercise</span><svg class="swarr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="sesdock" id="sesDock"><div class="dkrow1"><span class="wclock"><span id="sesClock" class="segbox" role="img" aria-label="0:00"></span></span><div class="dkmid"><span class="dktitle" id="sesDkTitle"></span><div class="dkdots" id="sesDots"></div></div><button class="sescoach" id="sesCoach" type="button" aria-label="Gym Coach"><svg width="34" height="34" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="9" width="22" height="16" rx="6"/><circle cx="12" cy="17" r="2.2"/><circle cx="20" cy="17" r="2.2"/><path d="M16 9V5M3 17v3M29 17v3"/></svg></button></div>
      <div class="dkrow2"><button class="pillbtn danger" id="sesDiscard" type="button"><span>Discard</span></button><button class="pillbtn primary" id="sesFinish" type="button"><span>End Workout</span></button></div></div></div></div>

  <details class="democtl" id="demoCtl"><summary>Mockup Controls</summary><div class="ctrls"><div class="p17seg" role="group" aria-label="Top row in Workout View"><button id="sAtt" type="button" aria-pressed="true">Attempt Lift</button><button id="sSore" type="button" aria-pressed="true">Muscle Sore</button><button id="sMach" type="button" aria-pressed="true" hidden>Machine</button><button id="sAttach" type="button" aria-pressed="true" hidden>Attachment</button></div><div class="p17seg" role="group" aria-label="Exercise type"><button id="xBench" type="button" aria-pressed="true">Barbell</button><button id="xMach" type="button" aria-pressed="false">Machine</button><button id="xCable" type="button" aria-pressed="false">Cable</button><button id="xBoth" type="button" aria-pressed="false">Both</button></div><div class="p17seg" role="group" aria-label="View"><button id="vSet" type="button" aria-pressed="true">Settings View</button><button id="vLive" type="button" aria-pressed="false">Workout View</button></div><div class="p17seg" role="group" aria-label="Rank size"><button id="rSm" type="button" aria-pressed="false">Smallest Rank</button><button id="rMid" type="button" aria-pressed="false">Gold II</button><button id="rBig" type="button" aria-pressed="true">Biggest Rank</button></div><button class="p17reset tipK" type="button">Tip: Progress</button><button id="mMem" type="button" class="p17reset" aria-pressed="true">Set Memory</button><button id="lReset" type="button" class="p17reset">Reset Workout</button><div class="p17seg" role="group" aria-label="Exercise name"><button id="nShort" type="button" aria-pressed="true">Short Name</button><button id="nLong" type="button" aria-pressed="false">Long Name</button></div></div></details>
  <div class="p17stat" id="status" role="status" aria-live="polite"></div>
</main>
<script>${js}</script>`;
fs.writeFileSync(S+'/ex-mock.html',out);console.log(out.length);
