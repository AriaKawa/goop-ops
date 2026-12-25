# Packs the rendered skies: python3 art/webp.py  (needs Pillow). Writes art/sky-<map>.webp next to the PNGs.
import glob
from PIL import Image,ImageFilter
for f in glob.glob(__file__.rsplit('/',1)[0]+'/sky-*.png'):
    im=Image.open(f).convert('RGBA');a=im.getchannel('A')
    # clear sky gets a cloud-like colour, so cloud edges don't pick up black
    rgb=Image.composite(im.convert('RGB'),Image.new('RGB',im.size,(205,200,200)),a.point(lambda v:255 if v>2 else 0))
    g=ImageFilter.GaussianBlur(.8)  # takes off the render's grain, which would not compress
    rgb=rgb.filter(g);rgb.putalpha(a.filter(g));rgb.save(f[:-3]+'webp',quality=74,alpha_quality=60,method=6,exact=True)
