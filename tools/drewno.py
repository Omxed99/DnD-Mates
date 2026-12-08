"""Bezszwowa tekstura litego drewna (bez desek): słoje, włókna, pory, delikatne sęki."""
import numpy as np, sys
from PIL import Image, ImageFilter
W,H=1024,512
def pnoise(fx,fy,seed,gauss=True,power=2.0):
    r=np.random.default_rng(seed);n=r.standard_normal((H,W));F=np.fft.fft2(n)
    ky=np.fft.fftfreq(H)[:,None]*H;kx=np.fft.fftfreq(W)[None,:]*W
    k=np.sqrt((kx/fx)**2+(ky/fy)**2)+1e-6
    F*=np.exp(-k**2) if gauss else 1/(1+k**power)
    o=np.real(np.fft.ifft2(F));return (o-o.mean())/o.std()
yy,xx=np.mgrid[0:H,0:W].astype(float)
seed=int(sys.argv[2]) if len(sys.argv)>2 else 3
# faza słojów: całkowita liczba słojów na wysokość => bezszwowo w pionie
K=16
warp=pnoise(2.5,1.2,seed+1)*0.9+pnoise(6,2.5,seed+2)*0.18
arch=0.55*np.cos(2*np.pi*xx/W+0.7)+0.25*np.cos(4*np.pi*xx/W+2.1)
phase=2*np.pi*K*yy/H+2*np.pi*(warp+arch)*1.2+pnoise(1.5,3,seed+3)*0.8
fr=(phase/(2*np.pi))%1.0
ring=np.exp(-((fr-0.5)/0.10)**2)*0.55+np.exp(-((fr-0.5)/0.025)**2)*0.8+np.exp(-((fr-0.15)/0.06)**2)*0.12
fiber=pnoise(1.2,90,seed+4,gauss=False,power=2.2)     # długie włókna
pores=pnoise(5,160,seed+5,gauss=False,power=1.6)
tone=pnoise(3,2,seed+6)
knots=np.zeros((H,W));rng=np.random.default_rng(seed)
for _ in range(2):
    kx,ky=rng.uniform(0,W),rng.uniform(0,H);rx,ry=rng.uniform(9,16),rng.uniform(5,9)
    dx=((xx-kx+W/2)%W)-W/2;dy=((yy-ky+H/2)%H)-H/2;d=np.sqrt((dx/rx)**2+(dy/ry)**2)
    knots+=np.exp(-d**2*1.5)*0.7+np.clip(np.sin(d*4.5)*np.exp(-d*.75),0,1)*0.16
L=0.6+0.045*fiber+0.05*tone-0.2*np.clip(ring,0,1.3)-0.05*np.clip(pores-1,0,3)/2-0.3*np.clip(knots,0,1)
L=np.clip(L,0,1)
def colorize(L,dark,light):
    dark=np.array(dark)/255;light=np.array(light)/255
    return (np.clip(dark*(1-L[...,None])+light*L[...,None],0,1)*255).astype(np.uint8)
mode=sys.argv[1]
img=colorize(L**0.9,(126,84,44),(244,220,180)) if mode=='light' else colorize(L**1.35,(8,4,2),(96,60,34))
im=Image.fromarray(img).filter(ImageFilter.GaussianBlur(.45))
im.save(f'/tmp/wood/{mode}.png');im.convert('RGB').save(f'/tmp/wood/{mode}.webp',quality=80,method=6)
print(mode,'ok')
