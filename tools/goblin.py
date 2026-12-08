"""Logo GoblinVTT v3: oryginalny goblin w stylu kreskówkowym (kontury, cel-shading)."""
import math
OUT='#22200f'
def P(d,fill,sw=6,extra=''):return f'<path d="{d}" fill="{fill}" stroke="{OUT}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def mirror(d):
    import re
    out=[]
    for tok in re.split(r'([MCLQZA])',d):
        if tok in 'MCLQZA' or not tok.strip():out.append(tok);continue
        v=[float(x) for x in tok.replace(',',' ').split()]
        out.append(' '.join(f'{512-v[i]:.1f} {v[i+1]:.1f}' for i in range(0,len(v),2)))
    return ''.join(out)
def bez(p,t):
    u=1-t;return tuple(u**3*p[0][k]+3*u*u*t*p[1][k]+3*u*t*t*p[2][k]+t**3*p[3][k] for k in (0,1))
# ucho: długie, prawie poziome, czubek lekko w górę, z wcięciem
EAR="M160 200 C110 186 40 170 -40 176 C-18 196 -6 210 6 222 C-2 228 -4 236 2 242 C50 270 110 300 160 312 Z"
EAR_IN="M156 214 C110 204 56 196 6 198 C40 232 100 272 156 290 Z"
EAR_SH="M156 252 C120 246 70 232 24 214 C60 250 108 280 156 292 Z"
HEAD="M256 86 C336 86 394 126 402 194 C408 244 398 286 378 322 C352 370 304 420 256 436 C208 420 160 370 134 322 C114 286 104 244 110 194 C118 126 176 86 256 86 Z"
HEAD_SH="M396 150 C410 210 402 276 378 322 C352 370 304 420 256 436 C302 408 342 358 362 308 C382 258 388 204 374 150 Z"
# kolczyki: lewe ucho goblina = prawa strona obrazka; dolna krawędź ucha (lustrzana)
BOT=[(512-x,y) for x,y in ((2,242),(50,270),(110,300),(160,312))]
rings=[]
for t,r,w in ((0.22,22,7),(0.45,18,6)):
    ex,ey=bez(BOT,t);ex2,ey2=bez(BOT,t+0.01);tx,ty=ex2-ex,ey2-ey;l=math.hypot(tx,ty);nx,ny=ty/l,-tx/l
    if ny<0:nx,ny=-nx,-ny
    hole=(ex-nx*12,ey-ny*12);c=(hole[0]+nx*r,hole[1]+ny*r);rings.append((hole,c,r,w))
def ring_full(c,r,w):return f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="none" stroke="{OUT}" stroke-width="{w+4}"/><circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="none" stroke="#c7ccd3" stroke-width="{w}"/>'
def ring_front(hole,c,r,w):
    a0=math.atan2(hole[1]-c[1],hole[0]-c[0]);a1=a0+1.05
    x0,y0=c[0]+r*math.cos(a0),c[1]+r*math.sin(a0);x1,y1=c[0]+r*math.cos(a1),c[1]+r*math.sin(a1)
    d=f'M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}'
    return f'<path d="{d}" fill="none" stroke="{OUT}" stroke-width="{w+4}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#e9ecef" stroke-width="{w}" stroke-linecap="round"/>'
def ring_shine(c,r,w):return f'<path d="M{c[0]-r*.7:.1f} {c[1]+r*.45:.1f} A{r} {r} 0 0 0 {c[0]+r*.3:.1f} {c[1]+r*.95:.1f}" fill="none" stroke="#fff" stroke-width="{max(1.6,w*.3):.1f}" stroke-linecap="round" opacity=".9"/>'
SKIN='#93a352';SKIN_SH='#727f3a';EAR_INC='#b98f7a';EAR_INS='#9a7262'
EYE_L="M160 240 C178 204 230 196 252 230 C244 260 208 270 182 264 C170 258 162 250 160 240 Z"
EYE_R=mirror(EYE_L)
LID_L="M156 238 C176 200 232 192 256 228"
LID_R=mirror(LID_L)
MOUTH="M170 318 C210 336 302 336 342 318 C336 360 300 388 256 390 C212 388 176 360 170 318 Z"
TOP_TEETH="M176 322 L186 346 L198 326 L210 352 L222 330 L234 356 L246 332 L256 358 L266 332 L278 356 L290 330 L302 352 L314 326 L326 346 L336 322"
BOT_TEETH="M194 374 L206 354 L218 378 L230 356 L244 382 L256 358 L268 382 L282 356 L294 378 L306 354 L318 374"
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-56 -24 624 560">
<defs><clipPath id="hc"><path d="{HEAD}"/></clipPath><clipPath id="mc"><path d="{MOUTH}"/></clipPath>
<clipPath id="eL"><path d="{EYE_L}"/></clipPath><clipPath id="eR"><path d="{EYE_R}"/></clipPath>
<radialGradient id="iris" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#ffe27a"/><stop offset=".6" stop-color="#e3a92c"/><stop offset="1" stop-color="#9c6312"/></radialGradient></defs>
{''.join(ring_full(c,r,w) for h,c,r,w in rings)}
{P(EAR,SKIN)}{P(EAR_IN,EAR_INC,0)}{P(EAR_SH,EAR_INS,0)}
{P(mirror(EAR),SKIN)}{P(mirror(EAR_IN),EAR_INC,0)}{P(mirror(EAR_SH),EAR_INS,0)}
{''.join(f'<ellipse cx="{h[0]:.1f}" cy="{h[1]:.1f}" rx="{w*.8:.1f}" ry="{w*.6:.1f}" fill="#3a2a20"/>' for h,c,r,w in rings)}
{''.join(ring_front(*x) for x in rings)}{''.join(ring_shine(c,r,w) for h,c,r,w in rings)}
{P(HEAD,SKIN)}
<g clip-path="url(#hc)"><path d="{HEAD_SH}" fill="{SKIN_SH}"/><path d="M114 300 C160 360 210 400 256 410 C302 400 352 360 398 300 L398 460 L114 460 Z" fill="{SKIN_SH}" opacity=".45"/>
<ellipse cx="214" cy="128" rx="54" ry="22" fill="#fff" opacity=".13" transform="rotate(-14 214 128)"/></g>
<path d="{HEAD}" fill="none" stroke="{OUT}" stroke-width="6"/>
<g fill="{SKIN_SH}"><circle cx="300" cy="124" r="7"/><circle cx="318" cy="140" r="4"/><circle cx="190" cy="290" r="3.5"/><circle cx="202" cy="298" r="3"/><circle cx="322" cy="290" r="3.5"/><circle cx="310" cy="298" r="3"/></g>
{P(EYE_L,'#f7f2df',4)}{P(EYE_R,'#f7f2df',4)}
<g clip-path="url(#eL)"><circle cx="212" cy="236" r="25" fill="url(#iris)" stroke="#5a3a0a" stroke-width="2.5"/><ellipse cx="212" cy="237" rx="6" ry="13" fill="#1a120a"/><circle cx="221" cy="226" r="6" fill="#fff"/><path d="M160 214 C190 206 230 206 252 222 L252 238 C230 226 190 226 160 236 Z" fill="#000" opacity=".18"/></g>
<g clip-path="url(#eR)"><circle cx="300" cy="236" r="25" fill="url(#iris)" stroke="#5a3a0a" stroke-width="2.5"/><ellipse cx="300" cy="237" rx="6" ry="13" fill="#1a120a"/><circle cx="309" cy="226" r="6" fill="#fff"/><path d="M352 214 C322 206 282 206 260 222 L260 238 C282 226 322 226 352 236 Z" fill="#000" opacity=".18"/></g>
<path d="{LID_L}" fill="none" stroke="{OUT}" stroke-width="8" stroke-linecap="round"/><path d="{LID_R}" fill="none" stroke="{OUT}" stroke-width="8" stroke-linecap="round"/>
<path d="M156 200 C182 182 218 180 242 192" fill="none" stroke="{OUT}" stroke-width="7" stroke-linecap="round"/>
<path d="M356 200 C330 182 294 180 270 192" fill="none" stroke="{OUT}" stroke-width="7" stroke-linecap="round"/>
<path d="M248 262 C246 280 240 290 234 296 C244 304 268 304 278 296 C272 290 266 280 264 262" fill="{SKIN_SH}" stroke="{OUT}" stroke-width="4" stroke-linejoin="round"/>
<ellipse cx="246" cy="294" rx="4" ry="3" fill="{OUT}"/><ellipse cx="266" cy="294" rx="4" ry="3" fill="{OUT}"/>
{P(MOUTH,'#5a1f1c',6)}
<g clip-path="url(#mc)"><path d="M170 318 C210 336 302 336 342 318 L342 300 L170 300 Z" fill="#c7707a"/>
<path d="{TOP_TEETH} L334 300 L178 300 Z" fill="#fbf6e6" stroke="{OUT}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M170 380 L190 380 {BOT_TEETH} L330 380 L340 400 L170 400 Z" fill="#fbf6e6" stroke="{OUT}" stroke-width="2.5" stroke-linejoin="round"/></g>
<path d="{MOUTH}" fill="none" stroke="{OUT}" stroke-width="6" stroke-linejoin="round"/>
<path d="M162 316 C166 312 170 312 172 318" fill="none" stroke="{OUT}" stroke-width="4" stroke-linecap="round"/><path d="M350 316 C346 312 342 312 340 318" fill="none" stroke="{OUT}" stroke-width="4" stroke-linecap="round"/>
</svg>'''
open('/tmp/goblin/goblin.svg','w').write(svg);print('ok')
