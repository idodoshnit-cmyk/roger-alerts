#!/usr/bin/env python3
"""Photographic cloud layer for the sky dome (82_sky.js SKY_FS) from a Poly Haven *_puresky HDRI (CC0).

usage: python3 -I skyclouds.py <in.hdr> <out.jpg> [size=1024] [debug_dir]

Output: square azimuthal-equidistant ("fisheye") map of the upper hemisphere, zenith in the centre, horizon on the inscribed circle.
  texel (x,y): dx=(x+.5)/N*2-1, dy=(y+.5)/N*2-1, r=|d| ; elevation = (1-r)*90 deg ; azimuth = atan2(dx,-dy)  (shader: az=atan(d.x,-d.z))
  R = cloud density (0 clear sky .. 1 opaque cloud)
  G = cloud shade (0 dark base .. 1 sun-lit top), only meaningful where R>0
  B = sun-side silver lining hint (thin cloud near the HDRI sun) - unused by the shader for now
The clear-sky colour is NOT stored: the game draws its own time-of-day sky and only composites these clouds over it.
"""
import sys, os, math
import numpy as np
from PIL import Image


def read_hdr(path):
    with open(path, 'rb') as f:
        data = f.read()
    # header
    i = 0
    while True:
        j = data.index(b'\n', i)
        line = data[i:j]
        i = j + 1
        if line.strip() == b'':
            break
    j = data.index(b'\n', i)
    res = data[i:j].split()
    i = j + 1
    H, W = int(res[1]), int(res[3])
    assert res[0] == b'-Y' and res[2] == b'+X', res
    buf = np.frombuffer(data, dtype=np.uint8, offset=i)
    out = np.zeros((H, W, 4), np.uint8)
    p = 0
    for y in range(H):
        if buf[p] == 2 and buf[p + 1] == 2 and (int(buf[p + 2]) << 8 | int(buf[p + 3])) == W:
            p += 4
            for c in range(4):
                x = 0
                row = out[y, :, c]
                while x < W:
                    n = int(buf[p]); p += 1
                    if n > 128:
                        n -= 128
                        row[x:x + n] = buf[p]; p += 1
                    else:
                        row[x:x + n] = buf[p:p + n]; p += n
                    x += n
        else:  # flat
            out[y] = buf[p:p + W * 4].reshape(W, 4); p += W * 4
    e = out[..., 3].astype(np.int32)
    f = np.where(e > 0, np.ldexp(1.0, e - 136), 0.0)
    rgb = out[..., :3].astype(np.float64) * f[..., None]
    return rgb.astype(np.float32)


def blur(a, r):
    """separable box blur x3 (approx gaussian), wrap in x, clamp in y"""
    if r < 1:
        return a
    for _ in range(3):
        k = 2 * r + 1
        c = np.cumsum(np.concatenate([a[:, -r - 1:], a, a[:, :r]], axis=1), axis=1)
        a = (c[:, k:] - c[:, :-k]) / k
        pad = np.concatenate([np.repeat(a[:1], r + 1, 0), a, np.repeat(a[-1:], r, 0)], 0)
        c = np.cumsum(pad, axis=0)
        a = (c[k:] - c[:-k]) / k
    return a


def main():
    src, dst = sys.argv[1], sys.argv[2]
    N = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
    dbg = sys.argv[4] if len(sys.argv) > 4 else None
    rgb = read_hdr(src)
    H, W, _ = rgb.shape
    Hh = H // 2  # upper hemisphere rows (row 0 = zenith)
    up = rgb[:Hh].astype(np.float64)
    elev = (0.5 - (np.arange(Hh) + 0.5) / H) * 180.0  # degrees, 90 at top
    L = 0.2126 * up[..., 0] + 0.7152 * up[..., 1] + 0.0722 * up[..., 2]
    S = up.sum(-1) + 1e-9
    br = up[..., 2] / S   # blue ratio: clear sky high, cloud ~ grey
    rr = up[..., 0] / S
    # the HDRI sun: brightest pixel
    sy, sx = np.unravel_index(np.argmax(L), L.shape)
    sun_el = elev[sy]; sun_az = (sx + 0.5) / W * 2 * math.pi
    print('sun at elev %.1f az %.1f deg, L=%.0f' % (sun_el, math.degrees(sun_az), L[sy, sx]))
    # angular distance to the sun
    az = (np.arange(W) + 0.5) / W * 2 * math.pi
    el = np.radians(elev)
    dx = np.cos(el)[:, None] * np.sin(az)[None, :]; dz = np.cos(el)[:, None] * np.cos(az)[None, :]; dy = np.repeat(np.sin(el)[:, None], W, 1)
    sdx, sdz, sdy = math.cos(math.radians(sun_el)) * math.sin(sun_az), math.cos(math.radians(sun_el)) * math.cos(sun_az), math.sin(math.radians(sun_el))
    sang = np.degrees(np.arccos(np.clip(dx * sdx + dy * sdy + dz * sdz, -1, 1)))
    # LOCAL clear-sky reference: the sky is whiter near the sun and the horizon, so the reference blue ratio is the local maximum
    # (separable max filter over ~40 deg x 12 deg on a 4x downsampled map), smoothed and upsampled
    from numpy.lib.stride_tricks import sliding_window_view as swv
    f = 4
    sb = blur(br, 2)[::f, ::f]
    hx, hy = int(W / f * 40 / 360 / 2), int(H / f * 12 / 180 / 2)
    mx = swv(np.concatenate([sb[:, -hx:], sb, sb[:, :hx]], 1), 2 * hx + 1, axis=1).max(-1)
    mx = swv(np.concatenate([np.repeat(mx[:1], hy, 0), mx, np.repeat(mx[-1:], hy, 0)], 0), 2 * hy + 1, axis=0).max(-1)
    mx = blur(mx, 6)
    def up4(a):
        yy = np.clip((np.arange(Hh) + 0.5) / f - 0.5, 0, a.shape[0] - 1); xx = (np.arange(W) + 0.5) / f - 0.5
        y0 = np.floor(yy).astype(int); y1 = np.minimum(y0 + 1, a.shape[0] - 1); ty = (yy - y0)[:, None]
        x0 = np.floor(xx).astype(int) % a.shape[1]; x1 = (x0 + 1) % a.shape[1]; tx = (xx - np.floor(xx))[None, :]
        return (a[y0][:, x0] * (1 - tx) + a[y0][:, x1] * tx) * (1 - ty) + (a[y1][:, x0] * (1 - tx) + a[y1][:, x1] * tx) * ty
    clr = up4(mx) - 0.004
    grey = 0.335
    # whiteness: 0 = as blue as the local clear sky, 1 = neutral grey/white
    wh = np.clip((clr - br) / np.maximum(clr - grey, 0.03), 0, 1)
    # clear-sky luminance by normalized convolution over the clear pixels
    wclr = (1 - wh) ** 6
    lnum = blur((np.log(L + 1e-6) * wclr)[::f, ::f], 10); lden = blur(wclr[::f, ::f], 10)
    clrL = np.exp(up4(lnum / np.maximum(lden, 1e-4)))
    # cloud bases darker than the sky with little blue: luminance contrast to the clear sky adds evidence
    lc = np.clip(np.abs(np.log((L + 1e-6) / clrL)) / 1.0, 0, 1)
    dens = np.clip(wh * 1.25, 0, 1)
    dens = np.maximum(dens, np.minimum(lc, wh * 2.0))
    dens = np.clip((dens - 0.10) / 0.80, 0, 1)
    # near the horizon the clear sky itself turns white: fade out the evidence below ~3 deg
    dens *= np.clip((elev[:, None] - 1.0) / 4.0, 0, 1)
    # shade: cloud luminance relative to the sun-lit tops
    cl = L[dens > 0.5]
    ref = np.percentile(cl, 97) if cl.size else 1.0
    shade = np.clip((L / ref), 0, 1.4) ** 0.6
    shade = np.clip(shade, 0, 1)
    # sun mask: inside ~7 deg of the HDRI sun the photo is blown out: inpaint from the same elevation 70 deg away in azimuth
    px = W / 360.0  # pixels per degree of azimuth
    m = np.clip((sang - 10.0) / 6.0, 0, 1)      # 0 inside 10 deg of the HDRI sun, 1 beyond 16 deg
    w = (sang > 16.0).astype(np.float64)         # known pixels
    def fill(r):
        c = blur(w, max(1, int(r * px)))
        return blur(dens * w, max(1, int(r * px))) / np.maximum(c, 1e-4), blur(shade * w, max(1, int(r * px))) / np.maximum(c, 1e-4), c
    dA, sA, cA = fill(3.0); dB, sB, cB = fill(8.0); dC, sC, cC = fill(20.0)   # normalized convolution, fine to coarse
    tA = np.clip(cA / 0.3, 0, 1); tB = np.clip(cB / 0.3, 0, 1)
    dfill = dA * tA + (dB * tB + dC * (1 - tB)) * (1 - tA); sfill = sA * tA + (sB * tB + sC * (1 - tB)) * (1 - tA)
    # averaging clear sky and cloud gives a grey haze disc, so the fill only keeps cloud where the surroundings are clearly cloud; the rest becomes
    # clear sky with a ragged (noise-perturbed) edge
    rng = np.random.default_rng(3); nz = blur(rng.standard_normal(dens.shape), max(1, int(1.5 * px))); nz = nz / (np.abs(nz).max() + 1e-9)
    mr = np.clip(m + nz * 0.9, 0, 1)
    dfill = np.clip((dfill - 0.45) / 0.35, 0, 1) * dfill
    dens = dens * mr + dfill * (1 - mr); shade = shade * mr + sfill * (1 - mr)
    lining = np.clip(1 - sang / 40, 0, 1) * (1 - dens) * (dens > 0.05)
    # light denoise
    dens = blur(dens, 1); shade = blur(shade, 1)
    print('coverage: mean density %.3f, >0.5: %.1f %%' % (dens.mean(), 100 * (dens > 0.5).mean()))
    # resample to fisheye
    ys, xs = np.mgrid[0:N, 0:N]
    fx = (xs + 0.5) / N * 2 - 1; fy = (ys + 0.5) / N * 2 - 1
    r = np.sqrt(fx * fx + fy * fy)
    e = (1 - np.clip(r, 0, 1)) * 90.0
    a = np.arctan2(fx, -fy) % (2 * math.pi)
    # orientation: the HDRI sun goes to azimuth 0 (shader rotates the map by the game sun's azimuth)
    a = (a + sun_az) % (2 * math.pi)
    py = (90.0 - e) / 180.0 * H - 0.5
    px = a / (2 * math.pi) * W - 0.5

    def samp(img):
        y0 = np.clip(np.floor(py).astype(int), 0, Hh - 1); y1 = np.clip(y0 + 1, 0, Hh - 1); ty = np.clip(py - np.floor(py), 0, 1)
        x0 = np.floor(px).astype(int) % W; x1 = (x0 + 1) % W; tx = px - np.floor(px)
        return (img[y0, x0] * (1 - tx) + img[y0, x1] * tx) * (1 - ty) + (img[y1, x0] * (1 - tx) + img[y1, x1] * tx) * ty
    R = samp(dens); G = samp(shade); B = samp(lining)
    out = np.stack([R, G, B], -1)
    out[r > 1] = out[r > 1] * 0  # outside the horizon circle: no cloud
    img = Image.fromarray(np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8))
    img.save(dst, quality=88, subsampling=0)
    print('wrote', dst, os.path.getsize(dst), 'bytes; sun azimuth stored at 0, sun elevation %.1f' % sun_el)
    if dbg:
        os.makedirs(dbg, exist_ok=True)
        tm = up / (up + np.percentile(L, 60) * 2)
        Image.fromarray(np.clip(tm ** (1 / 2.2) * 255, 0, 255).astype(np.uint8)).resize((1024, 256)).save(os.path.join(dbg, 'eq_tm.jpg'))
        Image.fromarray((dens * 255).astype(np.uint8)).resize((1024, 256)).save(os.path.join(dbg, 'eq_dens.jpg'))
        Image.fromarray((shade * 255).astype(np.uint8)).resize((1024, 256)).save(os.path.join(dbg, 'eq_shade.jpg'))


main()
