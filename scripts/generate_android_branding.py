#!/usr/bin/env python3
"""
generate_android_branding.py — Generates crisp custom Android App Icons & Landscape Splash
Screens for Life Journey using actual game pixel-art & story assets.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ANDROID_ROOT = Path(__file__).resolve().parent.parent
WEB_ROOT = ANDROID_ROOT.parent / "game"
RES_DIR = ANDROID_ROOT / "android" / "app" / "src" / "main" / "res"


def load_font(size, bold=True):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    for fp in candidates:
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def build_master_icon(size=512):
    """Build a crisp, cozy RPG launcher icon featuring Life Journey pixel characters & home."""
    im = Image.new("RGBA", (size, size), (18, 26, 46, 255))
    draw = ImageDraw.Draw(im)

    # Warm twilight-to-golden sky gradient inside icon
    for y in range(size):
        t = y / (size - 1)
        r = int(20 + 28 * t)
        g = int(32 + 34 * t)
        b = int(64 + 26 * (1 - t))
        draw.line([(0, y), (size, y)], fill=(r, g, b, 255))

    # Warm glowing sunrise/golden sun behind town silhouette
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([96, 86, size - 96, size - 96], fill=(242, 188, 72, 95))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=28))
    im.alpha_composite(glow)

    # Subtle golden border circle/frame
    draw = ImageDraw.Draw(im)
    draw.ellipse([76, 76, size - 76, size - 76], outline=(232, 182, 74, 150), width=6)

    # Ground strip at bottom
    draw.rectangle([0, int(size * 0.72), size, size], fill=(28, 38, 60, 255))
    draw.rectangle([0, int(size * 0.72), size, int(size * 0.74)], fill=(217, 164, 65, 220))

    # Composite actual pixel-art Home + Player M & F crisp nearest-neighbor!
    home_p = WEB_ROOT / "assets" / "buildings" / "bldg_home.png"
    pm_p = WEB_ROOT / "assets" / "characters" / "char_player_m_casual.png"
    pf_p = WEB_ROOT / "assets" / "characters" / "char_player_f_casual.png"

    if home_p.exists():
        hb = Image.open(home_p).convert("RGBA")
        hw = int(size * 0.56)
        hh = int(hb.height * hw / hb.width)
        hb = hb.resize((hw, hh), Image.Resampling.NEAREST)
        im.alpha_composite(hb, ((size - hw) // 2, int(size * 0.73) - hh + 12))

    if pm_p.exists():
        pm = Image.open(pm_p).convert("RGBA").crop((0, 0, 48, 64))
        pm = pm.resize((48 * 3, 64 * 3), Image.Resampling.NEAREST)
        im.alpha_composite(pm, (int(size * 0.16), int(size * 0.78) - pm.height))

    if pf_p.exists():
        pf = Image.open(pf_p).convert("RGBA").crop((0, 0, 48, 64))
        pf = pf.resize((48 * 3, 64 * 3), Image.Resampling.NEAREST)
        im.alpha_composite(pf, (int(size * 0.84) - pf.width, int(size * 0.78) - pf.height))

    # Crisp golden "LIFE JOURNEY" ribbon pill at bottom
    pill_y0 = int(size * 0.78)
    pill_y1 = int(size * 0.91)
    draw.rounded_rectangle([64, pill_y0, size - 64, pill_y1], radius=18, fill=(22, 32, 56, 240), outline=(235, 184, 72, 255), width=4)
    f_title = load_font(36, bold=True)
    txt = "LIFE JOURNEY"
    bb = draw.textbbox((0, 0), txt, font=f_title)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    draw.text(((size - tw) // 2, pill_y0 + (pill_y1 - pill_y0 - th) // 2 - 4), txt, font=f_title, fill=(255, 232, 168, 255))
    return im


def make_round(im):
    w, h = im.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, w - 1, h - 1], fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def build_landscape_splash(w=1280, h=720):
    """Build a bright sunlit Citampi x Stardew 16:9 pixel-art splash screen."""
    bg_p = WEB_ROOT / "assets" / "backgrounds" / "bg_main_menu.png"
    if not bg_p.exists():
        bg_p = WEB_ROOT / "assets" / "stories" / "ch0_scene3_town_m.png"

    if bg_p.exists():
        im = Image.open(bg_p).convert("RGBA").resize((w, h), Image.Resampling.LANCZOS)
        # Subtle warm sunlit veil so Citampi wooden plaque pops cleanly
        overlay = Image.new("RGBA", (w, h), (42, 26, 12, 58))
        im.alpha_composite(overlay)
    else:
        im = Image.new("RGBA", (w, h), (107, 196, 245, 255))

    draw = ImageDraw.Draw(im)
    cw, ch = 820, 214
    x0, y0 = (w - cw) // 2, (h - ch) // 2 - 42
    # Warm Citampi wooden plaque + ivory cream parchment card
    draw.rounded_rectangle([x0, y0 + 8, x0 + cw, y0 + ch + 8], radius=26, fill=(74, 43, 19, 140))
    draw.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=24, fill=(122, 75, 38, 255))
    draw.rounded_rectangle([x0 + 6, y0 + 6, x0 + cw - 6, y0 + ch - 6], radius=20, fill=(232, 185, 104, 255))
    draw.rounded_rectangle([x0 + 11, y0 + 11, x0 + cw - 11, y0 + ch - 11], radius=16, fill=(255, 251, 240, 255))

    # Leafy green top badge pill
    draw.rounded_rectangle([w // 2 - 250, y0 + 22, w // 2 + 250, y0 + 54], radius=16, fill=(70, 168, 78, 255))

    f_sub = load_font(19, bold=True)
    f_big = load_font(66, bold=True)
    f_tag = load_font(19, bold=True)

    def center_text(text, y, font, color):
        bb = draw.textbbox((0, 0), text, font=font)
        tw = bb[2] - bb[0]
        draw.text(((w - tw) // 2, y), text, font=font, fill=color)

    center_text("SIMULASI KEHIDUPAN · LITERASI FINANSIAL", y0 + 27, f_sub, (255, 255, 255, 255))
    center_text("Life Journey", y0 + 66, f_big, (76, 43, 20, 255))
    center_text("Dari Bangku SMA Menuju Karier & Kemandirian Masa Depan", y0 + 154, f_tag, (123, 84, 52, 255))
    return im.convert("RGB")


def main():
    master = build_master_icon(512)
    icon_sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    fg_sizes = {
        "mipmap-mdpi": 108,
        "mipmap-hdpi": 162,
        "mipmap-xhdpi": 216,
        "mipmap-xxhdpi": 324,
        "mipmap-xxxhdpi": 432,
    }

    for folder, sz in icon_sizes.items():
        d = RES_DIR / folder
        d.mkdir(parents=True, exist_ok=True)
        sq = master.resize((sz, sz), Image.Resampling.LANCZOS)
        sq.save(d / "ic_launcher.png")
        make_round(sq).save(d / "ic_launcher_round.png")

        # Adaptive icon foreground (centered with safe-zone margin 66%)
        fsz = fg_sizes[folder]
        fg = Image.new("RGBA", (fsz, fsz), (0, 0, 0, 0))
        inner = int(fsz * 0.68)
        fg_art = make_round(master.resize((inner, inner), Image.Resampling.LANCZOS))
        fg.alpha_composite(fg_art, ((fsz - inner) // 2, (fsz - inner) // 2))
        fg.save(d / "ic_launcher_foreground.png")

    # Landscape splash screens
    splash_master = build_landscape_splash(1280, 720)
    splash_targets = {
        "drawable": (960, 540),
        "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480),
        "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960),
        "drawable-land-xxxhdpi": (1920, 1080),
    }
    for folder, (sw, sh) in splash_targets.items():
        d = RES_DIR / folder
        d.mkdir(parents=True, exist_ok=True)
        splash_master.resize((sw, sh), Image.Resampling.LANCZOS).save(d / "splash.png", optimize=True)

    # Also save a portrait fallback copy so Capacitor default portrait dirs never show old blue Capacitor logo
    for folder in ("drawable-port-mdpi", "drawable-port-hdpi", "drawable-port-xhdpi", "drawable-port-xxhdpi", "drawable-port-xxxhdpi"):
        d = RES_DIR / folder
        if d.exists():
            splash_master.resize((720, 405), Image.Resampling.LANCZOS).save(d / "splash.png", optimize=True)

    # Update ic_launcher_background.xml if present
    bg_xml = RES_DIR / "values" / "ic_launcher_background.xml"
    bg_xml.write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#162038</color>\n</resources>\n', encoding="utf-8")

    print("Generated all Life Journey Android Launcher Icons & Landscape Splash Screens!")


if __name__ == "__main__":
    main()
