# Makes Petros's spinning-Earth Atlas lighter with the same look (owner 20 Dec 2026): the continents' outline keeps only the points that
# matter (a point is dropped only when, in every frame, it sits within TOL units of the line between its neighbours; the drawing is 1470 units
# wide, so 1 unit is about 0.1 px on the 168 px Rank Up coin), every other keyframe (the Earth turns smoothly in between), short relative numbers.
# Run: python3 tools/rank-plates/titan-lite.py <his spinning titan.svg> img/rank/large/titan.svg [TOL=1.0] [STEP=2]
import re,sys,math
src,dst=sys.argv[1],sys.argv[2]
s=open(src).read()
m=re.search(r'(<animate attributeName="d"[^>]*values=")([^"]*)(")',s)
frames=[[ [list(map(int,p.split())) for p in re.findall(r'-?\d+ -?\d+',sp)] for sp in f.split('Z') if sp.strip()] for f in m.group(2).split(';')]
F=len(frames); NS=len(frames[0])
tol=float(sys.argv[3]) if len(sys.argv)>3 else 1.0
def segdist(p,a,b):
    ax,ay=a;bx,by=b;px,py=p;dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy
    if L==0: return math.hypot(px-ax,py-ay)
    t=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/L));return math.hypot(px-ax-t*dx,py-ay-t*dy)
keep=[]
for si in range(NS):
    n=len(frames[0][si]); k=[True]*n
    # greedy: drop point i if, in every frame, it lies within tol of segment prev-kept..next
    last=0
    for i in range(1,n-1):
        ok=all(segdist(fr[si][i],fr[si][last],fr[si][i+1])<=tol for fr in frames)
        if ok: k[i]=False
        else: last=i
    keep.append(k)
def enc(fr):
    out=[]
    for si,sp in enumerate(fr):
        pts=[p for p,k in zip(sp,keep[si]) if k]
        d='M%d %d'%tuple(pts[0])+'l'
        prev=pts[0];parts=[]
        for p in pts[1:]:
            parts.append((p[0]-prev[0],p[1]-prev[1]));prev=p
        t=''
        for x,y in parts:
            for v in (x,y):
                sv=str(v)
                if t and not t.endswith('l') and v>=0: t+=' '
                t+=sv
        out.append(d+t+'Z')
    return ''.join(out)
STEP=int(sys.argv[4]) if len(sys.argv)>4 else 2
vals=[enc(f) for f in frames[::STEP]]
new=s[:m.start(2)]+';'.join(vals)+s[m.end(2):]
# static path d (spin + frozen) = frame 0 encoded
old0=m.group(2).split(';')[0]
new=new.replace('d="'+old0+'"','d="'+vals[0]+'"')
print('points kept',sum(sum(k) for k in keep),'of',sum(len(k) for k in keep),'size',len(s),'->',len(new))
# ids get a prefix, so it can also be inlined next to the plates
for i in re.findall(r'\sid="([^"]+)"',new): new=new.replace('id="%s"'%i,'id="tt-%s"'%i).replace('#%s)'%i,'#tt-%s)'%i)
new=re.sub(r'<\?xml[^>]*>\s*','',new)
open(dst,'w').write(new.rstrip()+'\n')
