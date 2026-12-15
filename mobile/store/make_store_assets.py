"""
Brand mark + Google Play store graphics for The Power Trainer (reproducible).

    python mobile/store/make_store_assets.py [raw-screenshots-dir] [--write-res]

Writes into mobile/store/:
  icon-512.png             Play app icon, 512x512, full-bleed square (Play rounds it)
  feature-graphic.png      1024x500
  screenshots/NN-*.png     1080x2160 phone screenshots with captions (2:1, Play's max)
With --write-res it also regenerates the app's launcher icon from the same mark:
  app/src/main/res/drawable/ic_launcher_{foreground,background}.xml (adaptive, API 26+)
  app/src/main/res/mipmap-*/ic_launcher{,_round}.png                (legacy, API 24-25)
  feature/auth/src/main/res/drawable/ic_dumbbell.xml                (Compose splash)

The mark: a white dumbbell (outer plate, collar plate, bar) on a green
diagonal gradient - the app's existing identity (#22B14C family), refined.
Geometry is in the 108x108 adaptive-icon viewport (safe zone 21..87).
Font: Inter (SIL OFL), downloaded once into mobile/build/fonts.
Raw screenshots: 1080x2400 emulator captures, customer screens only.
"""
import os
import sys
import urllib.request

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # mobile/
FONT_DIR = os.path.join(ROOT, "build", "fonts")
INTER_URL = "https://github.com/google/fonts/raw/main/ofl/inter/Inter%5Bopsz,wght%5D.ttf"

GREEN_LIGHT = (0x27, 0xBD, 0x55)   # gradient start (icon)
GREEN = (0x22, 0xB1, 0x4C)
GREEN_DARK = (0x17, 0x8C, 0x3B)
GREEN_ICON_END = (0x12, 0x78, 0x33)  # gradient end (icon)
GREEN_DEEP = (0x0B, 0x4A, 0x22)    # splash / backgrounds
WHITE = (255, 255, 255)
STATUS_BAR_PX = 70                 # demo-mode status bar on 1080x2400 captures

# Refined dumbbell: (x0, y0, x1, y1, corner radius) in the 108 viewport.
MARK = [
    (30.0, 38.0, 40.0, 70.0, 3.0),   # left outer plate
    (40.0, 44.0, 45.5, 64.0, 2.0),   # left collar plate
    (44.5, 51.25, 63.5, 56.75, 1.5),  # bar
    (62.5, 44.0, 68.0, 64.0, 2.0),   # right collar plate
    (68.0, 38.0, 78.0, 70.0, 3.0),   # right outer plate
]
MARK_BOX = (30.0, 38.0, 78.0, 70.0)


# ---------------------------------------------------------------- helpers

def font(size, weight=700):
    os.makedirs(FONT_DIR, exist_ok=True)
    path = os.path.join(FONT_DIR, "Inter-Variable.ttf")
    if not os.path.exists(path):
        urllib.request.urlretrieve(INTER_URL, path)
    f = ImageFont.truetype(path, size)
    try:
        values = []
        for axis in f.get_variation_axes():
            name = axis.get("name", b"")
            name = (name.decode() if isinstance(name, bytes) else str(name)).lower()
            if name.startswith("weight"):
                values.append(weight)
            elif "optical" in name:
                values.append(min(max(size, axis["minimum"]), axis["maximum"]))
            else:
                values.append(axis["default"])
        f.set_variation_by_axes(values)
    except Exception:
        pass
    return f


def gradient(w, h, c1, c2, diagonal=True):
    """Linear gradient c1 -> c2 (top-left -> bottom-right, or top -> bottom)."""
    if diagonal:
        n = w + h
        ramp = Image.linear_gradient("L").resize((n, 1))
        vals = [ramp.getpixel((i, 0)) for i in range(n)]
        mask = Image.new("L", (w, h))
        mask.putdata([vals[x + y] for y in range(h) for x in range(w)])
    else:
        mask = Image.linear_gradient("L").resize((w, h))
    return Image.composite(Image.new("RGB", (w, h), c2), Image.new("RGB", (w, h), c1), mask)


def rounded(img, radius):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], radius, fill=255)
    out = img.convert("RGBA")
    out.putalpha(mask)
    return out


def shadow(size, radius, blur, alpha=110):
    w, h = size
    sh = Image.new("RGBA", (w + blur * 4, h + blur * 4), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        [blur * 2, blur * 2, blur * 2 + w, blur * 2 + h], radius, fill=(0, 0, 0, alpha))
    return sh.filter(ImageFilter.GaussianBlur(blur))


# ---------------------------------------------------------------- the mark

def mark_layer(size, scale_box=None):
    """RGBA layer (size x size) with the white mark; scale_box overrides the
    108-viewport mapping (x0,y0,x1,y1 in px) to fit the mark into a box."""
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if scale_box:
        x0, y0, x1, y1 = scale_box
        bx0, by0, bx1, by1 = MARK_BOX
        s = min((x1 - x0) / (bx1 - bx0), (y1 - y0) / (by1 - by0))
        ox = x0 + ((x1 - x0) - (bx1 - bx0) * s) / 2 - bx0 * s
        oy = y0 + ((y1 - y0) - (by1 - by0) * s) / 2 - by0 * s
    else:
        s, ox, oy = size / 108.0, 0.0, 0.0
    for (a, b, c, e, r) in MARK:
        d.rounded_rectangle([ox + a * s, oy + b * s, ox + c * s, oy + e * s], r * s, fill=WHITE)
    return layer


def badge(size, corner=0.0, circle=False, mark_scale_box=None):
    """Gradient tile with the mark, rendered 4x then downscaled."""
    S = size * 4
    bg = gradient(S, S, GREEN_LIGHT, GREEN_ICON_END).convert("RGBA")
    # soft top-left highlight for depth
    hl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(hl).ellipse([-S * 0.35, -S * 0.45, S * 0.75, S * 0.55], fill=(255, 255, 255, 34))
    bg = Image.alpha_composite(bg, hl.filter(ImageFilter.GaussianBlur(S * 0.08)))
    m = mark_layer(S, mark_scale_box and tuple(v * 4 for v in mark_scale_box))
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sh.paste((0, 40, 16, 70), (0, 0), m)
    bg = Image.alpha_composite(bg, sh.filter(ImageFilter.GaussianBlur(S * 0.012)).transform(
        (S, S), Image.AFFINE, (1, 0, 0, 0, 1, -S * 0.008)))
    bg = Image.alpha_composite(bg, m)
    if circle or corner:
        mask = Image.new("L", (S, S), 0)
        d = ImageDraw.Draw(mask)
        if circle:
            d.ellipse([0, 0, S - 1, S - 1], fill=255)
        else:
            d.rounded_rectangle([0, 0, S - 1, S - 1], corner * S, fill=255)
        bg.putalpha(mask)
    return bg.resize((size, size), Image.LANCZOS)


def make_icon(out):
    # Play icon: full-bleed square; mark at ~64% width (Play adds the rounding).
    p = 512 * 0.18
    badge(512, mark_scale_box=(p, p, 512 - p, 512 - p)).convert("RGB").save(out, optimize=True)


# ---------------------------------------------------------------- Android res

def rrect_path(x0, y0, x1, y1, r):
    w, h = x1 - x0, y1 - y0
    f = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")
    return (f"M{f(x0 + r)},{f(y0)} h{f(w - 2 * r)} a{f(r)},{f(r)} 0 0 1 {f(r)},{f(r)} "
            f"v{f(h - 2 * r)} a{f(r)},{f(r)} 0 0 1 {f(-r)},{f(r)} h{f(-(w - 2 * r))} "
            f"a{f(r)},{f(r)} 0 0 1 {f(-r)},{f(-r)} v{f(-(h - 2 * r))} a{f(r)},{f(r)} 0 0 1 {f(r)},{f(-r)} Z")


def hexc(c, a=0xFF):
    return "#%02X%02X%02X%02X" % (a, *c)


# No "--" here: it is illegal inside XML comments (broke the resource parser once).
GENERATED = "Generated by mobile/store/make_store_assets.py (write-res mode); edit the script, not this file."
assert "--" not in GENERATED


def write_res():
    res = os.path.join(ROOT, "app", "src", "main", "res")
    paths = "\n".join(f'    <path android:fillColor="#FFFFFFFF" android:pathData="{rrect_path(*m)}" />' for m in MARK)
    fg = f"""<?xml version="1.0" encoding="utf-8"?>
<!-- {GENERATED}
     White dumbbell mark (outer plate, collar plate, bar) inside the 66dp safe
     zone of the 108dp adaptive canvas. Also the monochrome icon and the
     Android 12+ system splash icon (Theme.App.Starting). -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
{paths}
</vector>
"""
    bg = f"""<?xml version="1.0" encoding="utf-8"?>
<!-- {GENERATED}
     Diagonal brand-green gradient behind the dumbbell mark. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:pathData="M0,0h108v108h-108z">
        <aapt:attr name="android:fillColor">
            <gradient
                android:startX="0"
                android:startY="0"
                android:endX="108"
                android:endY="108"
                android:type="linear">
                <item android:color="{hexc(GREEN_LIGHT)}" android:offset="0.0" />
                <item android:color="{hexc(GREEN_ICON_END)}" android:offset="1.0" />
            </gradient>
        </aapt:attr>
    </path>
</vector>
"""
    with open(os.path.join(res, "drawable", "ic_launcher_foreground.xml"), "w", newline="\n") as fh:
        fh.write(fg)
    with open(os.path.join(res, "drawable", "ic_launcher_background.xml"), "w", newline="\n") as fh:
        fh.write(bg)
    # Compose splash mark (feature:auth can't use :app resources).
    auth = os.path.join(ROOT, "feature", "auth", "src", "main", "res", "drawable", "ic_dumbbell.xml")
    with open(auth, "w", newline="\n") as fh:
        fh.write(fg.replace("Also the monochrome icon and the\n     Android 12+ system splash icon (Theme.App.Starting).",
                            "Copy for the Compose SplashRoute (:feature:auth)."))
    # Legacy launcher PNGs (API 24-25): 48dp at each density.
    for folder, px in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
        d = os.path.join(res, f"mipmap-{folder}")
        p = px * 0.2
        box = (p, p, px - p, px - p)
        badge(px, corner=0.22, mark_scale_box=box).save(os.path.join(d, "ic_launcher.png"), optimize=True)
        badge(px, circle=True, mark_scale_box=box).save(os.path.join(d, "ic_launcher_round.png"), optimize=True)
    print("launcher resources regenerated")


# ---------------------------------------------------------------- store art

def phone(shot, width, radius):
    """Screenshot (status bar trimmed) as a rounded phone screen of the given width."""
    shot = shot.convert("RGB").crop((0, STATUS_BAR_PX, shot.width, shot.height))
    h = round(shot.height * width / shot.width)
    return rounded(shot.resize((width, h), Image.LANCZOS), radius)


def make_feature_graphic(out, home_shot):
    W, H = 1024, 500
    img = gradient(W, H, GREEN_DARK, GREEN_DEEP).convert("RGBA")
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([560, -80, 1120, 560], fill=(0x22, 0xB1, 0x4C, 90))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(60)))

    img.alpha_composite(badge(120, corner=0.24, mark_scale_box=(22, 22, 98, 98)), (64, 104))

    d = ImageDraw.Draw(img)
    d.text((64, 250), "The Power Trainer", font=font(52, 800), fill=WHITE)
    d.text((64, 318), "Genuine supplements, delivered.", font=font(28, 500), fill=(220, 245, 228))
    d.text((64, 360), "Pay securely with any UPI app.", font=font(28, 500), fill=(220, 245, 228))

    screen = phone(home_shot, 300, 36)
    x, y = 668, 56
    img.alpha_composite(shadow(screen.size, 36, 14, 120), (x - 28, y - 20))
    bezel = Image.new("RGBA", (screen.width + 16, screen.height + 16), (0, 0, 0, 0))
    ImageDraw.Draw(bezel).rounded_rectangle([0, 0, bezel.width - 1, bezel.height - 1], 44, fill=(16, 24, 32, 255))
    img.alpha_composite(bezel, (x - 8, y - 8))
    img.alpha_composite(screen, (x, y))
    img.crop((0, 0, W, H)).convert("RGB").save(out, optimize=True)


SCREENS = [  # (raw file, output name, caption)
    ("01-home.png", "01-home.png", "Genuine supplements,\nall in one place"),
    ("02-shop.png", "02-shop.png", "Whey, isolates and\npre-workouts"),
    ("03-product.png", "03-product.png", "Every detail\nbefore you buy"),
    ("06-search.png", "04-search.png", "Find any product\nin seconds"),
    ("04-cart.png", "05-cart.png", "Simple bag,\nquick checkout"),
    ("08-onboarding-2.png", "06-upi.png", "Pay securely\nwith any UPI app"),
    ("10-onboarding-4.png", "07-offers.png", "Offers and\ntrainer pricing"),
]


def make_screenshot(raw_path, out, caption):
    W, H = 1080, 2160
    img = gradient(W, H, GREEN_DARK, GREEN_DEEP, diagonal=False).convert("RGBA")
    d = ImageDraw.Draw(img)
    f = font(76, 800)
    y = 110
    for line in caption.split("\n"):
        tw = d.textlength(line, font=f)
        d.text(((W - tw) / 2, y), line, font=f, fill=WHITE)
        y += 96
    screen = phone(Image.open(raw_path), 860, 56)
    x, top = (W - screen.width) // 2, 380
    img.alpha_composite(shadow(screen.size, 56, 22, 130), (x - 44, top - 30))
    img.alpha_composite(screen, (x, top))  # bottom bleeds off the canvas
    img.crop((0, 0, W, H)).convert("RGB").save(out, optimize=True)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    raw = args[0] if args else os.path.join(ROOT, "build", "store-raw")
    if "--write-res" in sys.argv:
        write_res()
    shots = os.path.join(HERE, "screenshots")
    os.makedirs(shots, exist_ok=True)
    make_icon(os.path.join(HERE, "icon-512.png"))
    make_feature_graphic(os.path.join(HERE, "feature-graphic.png"), Image.open(os.path.join(raw, "01-home.png")))
    for src, name, caption in SCREENS:
        make_screenshot(os.path.join(raw, src), os.path.join(shots, name), caption)
    for dirpath, _, files in os.walk(HERE):
        for fn in sorted(files):
            if fn.endswith(".png"):
                p = os.path.join(dirpath, fn)
                with Image.open(p) as im:
                    print(f"{os.path.relpath(p, HERE)}  {im.size[0]}x{im.size[1]}  {os.path.getsize(p) // 1024} KB")


if __name__ == "__main__":
    main()
