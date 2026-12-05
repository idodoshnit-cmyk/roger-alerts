#!/usr/bin/env python3
"""Tone statistics of images (photos vs game shots): luminance percentiles p5/p50/p95, RMS contrast, mean saturation, and the share of near-black / near-white pixels.
usage: imgstats.py img... (game shots: the top 0-12% and HUD corners are not excluded; use nohud shots)"""
import sys
from PIL import Image
import numpy as np
for f in sys.argv[1:]:
    im=np.asarray(Image.open(f).convert('RGB').resize((450,int(450*Image.open(f).size[1]/Image.open(f).size[0]))),dtype=np.float32)/255
    L=0.2126*im[...,0]+0.7152*im[...,1]+0.0722*im[...,2]
    mx=im.max(-1);mn=im.min(-1);sat=np.where(mx>0.02,(mx-mn)/np.maximum(mx,1e-3),0)
    p=np.percentile(L,[5,50,95])
    print(f"{f.split('/')[-1]:28s} p5 {p[0]:.2f} p50 {p[1]:.2f} p95 {p[2]:.2f} rms {L.std():.3f} sat {sat.mean():.2f} dark {(L<0.06).mean():.3f} clip {(L>0.97).mean():.3f}")
