"""Logo GoblinVTT: SVG z cieniowaniem → PNG (1024 i mniejsze)."""
import math
def bez(p0,p1,p2,p3,t):
    u=1-t;return (u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1])
def mirror(d):
    import re
    nums=re.split(r'([MCLZ])',d);out=[]
    for tok in nums:
        if tok in 'MCLZ' or not tok.strip():out.append(tok);continue
        v=[float(x) for x in tok.replace(',',' ').split()]
        out.append(' '.join(f'{512-v[i]:.1f} {v[i+1]:.1f}' for i in range(0,len(v),2)))
    return ''.join(out)
# ucho (lewe na obrazku): podstawa przy głowie, czubek na boki, lekko w górę
EAR_TOP=((150,190),(98,168),(16,146),(-44,150))
EAR_BOT=((-44,150),(-6,214),(72,300),(148,330))
ear=f"M{EAR_TOP[0][0]} {EAR_TOP[0][1]} C{EAR_TOP[1][0]} {EAR_TOP[1][1]} {EAR_TOP[2][0]} {EAR_TOP[2][1]} {EAR_TOP[3][0]} {EAR_TOP[3][1]} C{EAR_BOT[1][0]} {EAR_BOT[1][1]} {EAR_BOT[2][0]} {EAR_BOT[2][1]} {EAR_BOT[3][0]} {EAR_BOT[3][1]} Z"
ear_in="M148 208 C104 192 36 172 -14 170 C18 222 82 282 146 308 Z"
earR,earR_in=mirror(ear),mirror(ear_in)
# kolczyki na prawym uchu obrazka (lewe ucho goblina) — na dolnej krawędzi
bot=[(512-x,y) for (x,y) in EAR_BOT]
rings=[]
for t,r,w in ((0.38,24,8),(0.62,19,7)):
    ex,ey=bez(*bot,t)
    # normalna do krawędzi skierowana w dół-na zewnątrz
    t2=t+0.01;ex2,ey2=bez(*bot,t2);tx,ty=ex2-ex,ey2-ey;l=math.hypot(tx,ty);nx,ny=ty/l,-tx/l
    if ny<0:nx,ny=-nx,-ny
    hole=(ex-nx*13,ey-ny*13)          # dziurka 9 px nad krawędzią (w uchu)
    c=(hole[0]+nx*r,hole[1]+ny*r)   # kółko wisi przez dziurkę
    rings.append((hole,c,r,w))
ring_back=''.join(f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="none" stroke="#3d434c" stroke-width="{w+3}"/><circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="none" stroke="url(#silver)" stroke-width="{w}"/>' for hole,c,r,w in rings)
EARPOLY=[bez(*[(512-x,y) for (x,y) in EAR_TOP],i/40) for i in range(41)]+[bez(*bot,i/40) for i in range(41)]
def inside(pt,poly=None):
    poly=poly or EARPOLY;x,y=pt;c=False;n=len(poly)
    for i in range(n):
        x1,y1=poly[i];x2,y2=poly[(i+1)%n]
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1:c=not c
    return c
def front_arc(hole,c,r,w):
    a0=math.atan2(hole[1]-c[1],hole[0]-c[0]);a1=a0
    while a1<a0+math.pi and inside((c[0]+r*math.cos(a1+0.05),c[1]+r*math.sin(a1+0.05))):a1+=0.05
    a1+=0.08
    x0,y0=c[0]+r*math.cos(a0),c[1]+r*math.sin(a0);x1,y1=c[0]+r*math.cos(a1),c[1]+r*math.sin(a1)
    return f'<path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" fill="none" stroke="#3d434c" stroke-width="{w+3}" stroke-linecap="round"/><path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" fill="none" stroke="url(#silver)" stroke-width="{w}" stroke-linecap="round"/>'
holes=''.join(f'<ellipse cx="{h[0]:.1f}" cy="{h[1]:.1f}" rx="{w*0.75:.1f}" ry="{w*0.55:.1f}" fill="#24401a"/>' for h,c,r,w in rings)
fronts=''.join(front_arc(*x) for x in rings)
shine=''.join(f'<path d="M{c[0]-r*0.75:.1f} {c[1]+r*0.35:.1f} A{r} {r} 0 0 0 {c[0]+r*0.2:.1f} {c[1]+r*0.97:.1f}" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="{max(1.5,w*0.3):.1f}" stroke-linecap="round"/>' for h,c,r,w in rings)
head="M256 58 C344 58 398 124 400 204 C402 250 396 290 384 318 C360 384 302 452 256 482 C210 452 152 384 128 318 C116 290 110 250 112 204 C114 124 168 58 256 58 Z"
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-56 -40 624 624">
<defs>
 <radialGradient id="skin" cx="45%" cy="30%" r="75%"><stop offset="0" stop-color="#9ccf5c"/><stop offset=".55" stop-color="#7db343"/><stop offset="1" stop-color="#5c8f2e"/></radialGradient>
 <linearGradient id="earG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8a2a"/><stop offset="1" stop-color="#2f5d1b"/></linearGradient>
 <linearGradient id="earIn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d9a34"/><stop offset="1" stop-color="#7fb04a"/></linearGradient>
 <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".45" stop-color="#b9c0c8"/><stop offset="1" stop-color="#7d8590"/></linearGradient>
 <radialGradient id="eye" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9ddd2"/></radialGradient>
 <linearGradient id="tooth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf7ea"/><stop offset="1" stop-color="#d9cfb8"/></linearGradient>
 <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
 <clipPath id="headClip"><path d="{head}"/></clipPath>
 <clipPath id="mouthClip"><path d="M150 330 C204 370 308 370 362 330 C342 392 300 424 256 426 C212 424 170 392 150 330 Z"/></clipPath>
</defs>
<ellipse cx="256" cy="494" rx="120" ry="10" fill="#000" opacity=".18" filter="url(#soft)"/>
{ring_back}
<path d="{ear}" fill="url(#earG)" stroke="#24401a" stroke-width="5" stroke-linejoin="round"/>
<path d="{ear_in}" fill="url(#earIn)" opacity=".9"/>
<path d="{earR}" fill="url(#earG)" stroke="#24401a" stroke-width="5" stroke-linejoin="round"/>
<path d="{earR_in}" fill="url(#earIn)" opacity=".9"/>
{holes}{fronts}{shine}
<path d="{head}" fill="url(#skin)" stroke="#24401a" stroke-width="5"/>
<g clip-path="url(#headClip)">
 <path d="M112 300 C150 400 210 470 256 482 C302 470 362 400 400 300 L400 520 L112 520 Z" fill="#4f8228" opacity=".35"/>
 <ellipse cx="200" cy="120" rx="70" ry="40" fill="#fff" opacity=".12"/>
</g>
<circle cx="222" cy="106" r="14" fill="#6a9e35"/><circle cx="218" cy="102" r="5" fill="#a8d670" opacity=".6"/>
<circle cx="302" cy="120" r="9" fill="#6a9e35"/><circle cx="262" cy="160" r="8" fill="#6a9e35"/>
<ellipse cx="198" cy="250" rx="50" ry="40" fill="#5f9530" opacity=".85"/>
<ellipse cx="314" cy="250" rx="50" ry="40" fill="#5f9530" opacity=".85"/>
<path d="M162 242 C176 224 208 220 234 240 C226 262 198 270 178 262 C168 258 162 250 162 242 Z" fill="url(#eye)" stroke="#2c4a1c" stroke-width="2"/>
<path d="M350 242 C336 224 304 220 278 240 C286 262 314 270 334 262 C344 258 350 250 350 242 Z" fill="url(#eye)" stroke="#2c4a1c" stroke-width="2"/>
<ellipse cx="206" cy="246" rx="11" ry="15" fill="#d9a425"/><ellipse cx="306" cy="246" rx="11" ry="15" fill="#d9a425"/>
<path d="M206 232 C211 240 211 252 206 262 C201 252 201 240 206 232 Z" fill="#141a1f"/>
<path d="M306 232 C311 240 311 252 306 262 C301 252 301 240 306 232 Z" fill="#141a1f"/>
<circle cx="211" cy="240" r="3" fill="#fff"/><circle cx="311" cy="240" r="3" fill="#fff"/>
<path d="M118 216 C150 186 188 178 216 196 C238 210 258 210 260 228 C260 242 246 244 236 240 C214 230 192 222 168 228 C150 234 136 238 124 234 C114 230 112 222 118 216 Z" fill="#4c8226" stroke="#2c4a1c" stroke-width="2.5"/>
<path d="M394 216 C362 186 324 178 296 196 C274 210 254 210 252 228 C252 242 266 244 276 240 C298 230 320 222 344 228 C362 234 376 238 388 234 C398 230 400 222 394 216 Z" fill="#4c8226" stroke="#2c4a1c" stroke-width="2.5"/>
<path d="M138 320 C196 372 316 372 374 320 C358 406 308 448 256 454 C204 448 154 406 138 320 Z" fill="#3f6e1f" stroke="#24401a" stroke-width="3"/>
<path d="M150 330 C204 370 308 370 362 330 C342 392 300 424 256 426 C212 424 170 392 150 330 Z" fill="#5a2320"/>
<g clip-path="url(#mouthClip)" stroke="#8d8068" stroke-width="2">
 <path d="M150 330 L176 344 L172 390 L160 372 Z" fill="url(#tooth)"/>
 <path d="M180 346 L212 356 L210 404 L184 392 Z" fill="url(#tooth)"/>
 <path d="M216 357 L248 362 L248 414 L216 408 Z" fill="url(#tooth)"/>
 <path d="M264 362 L296 357 L296 408 L264 414 Z" fill="url(#tooth)"/>
 <path d="M300 356 L332 346 L328 392 L302 404 Z" fill="url(#tooth)"/>
 <path d="M336 344 L362 330 L352 372 L340 390 Z" fill="url(#tooth)"/>
</g>
<path d="M238 268 C238 252 274 252 274 268 C276 302 284 330 290 356 C292 378 276 396 256 396 C236 396 220 378 222 356 C228 330 236 302 238 268 Z" fill="#74aa3d" stroke="#2c4a1c" stroke-width="2.5"/>
<path d="M248 272 C248 300 244 330 240 350" stroke="#a8d670" stroke-width="5" stroke-linecap="round" opacity=".5" fill="none"/>
<path d="M222 332 C206 328 196 344 200 358 C204 370 214 378 226 376 Z" fill="#4c8226" stroke="#2c4a1c" stroke-width="2"/>
<path d="M290 332 C306 328 316 344 312 358 C308 370 298 378 286 376 Z" fill="#4c8226" stroke="#2c4a1c" stroke-width="2"/>
</svg>'''
open('/tmp/goblin/goblin.svg','w').write(svg)
print('ok',len(svg))
