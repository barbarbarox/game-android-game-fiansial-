#!/usr/bin/env python3
"""
sync_web_to_android.py — Syncs ../game (web source) cleanly into ./www/ for Android APK build.

What it does (WITHOUT modifying ../game at all!):
  1. Copies src/, data/, vendor/, assets/ (excluding dev-only _raw, _rejected, tools, tests).
  2. Optimizes heavy high-res Story CGs (assets/stories/*.png -> WebP q=85) and
     Anime Portraits (assets/portraits/**/*.png -> RGBA WebP q=86), shrinking assets
     from ~65 MB down to ~15 MB while keeping ALL pixel-art sprites 100% lossless PNG!
  3. Rewrites assets/stories/*.png & assets/portraits/*.png references inside www/ ONLY.
  4. Patches www/src/game/player.js to consume window.__LJ_MOBILE_INPUT__ (smooth 360-deg analog
     virtual joystick alongside Tap-to-Walk).
  5. Patches www/index.html to load mobile-controls.css & mobile-bridge.js + viewport-fit=cover.
"""

import os
import re
import shutil
from pathlib import Path
from PIL import Image

ANDROID_ROOT = Path(__file__).resolve().parent.parent
WEB_ROOT = ANDROID_ROOT.parent / "game"
MOBILE_SRC = ANDROID_ROOT / "mobile-src"
WWW = ANDROID_ROOT / "www"


def clean_and_copy():
    if WWW.exists():
        shutil.rmtree(WWW)
    WWW.mkdir(parents=True, exist_ok=True)

    # Copy index.html + core directories cleanly (excluding dev-only planning JSONs & legacy dialogues)
    shutil.copy2(WEB_ROOT / "index.html", WWW / "index.html")
    for sub in ("src", "vendor"):
        shutil.copytree(WEB_ROOT / sub, WWW / sub)

    DEV_DATA_PREFIXES = ("asset-briefs", "furniture-catalog", "v4.config", "v6.config", "v7-ai-cg-queue", "asset-identity", "items-types.v5")
    LEGACY_DIALOGUES = {"ayah.json", "ibu.json", "penjual.json", "teman.json"}
    def ignore_dev_data(cur_dir, names):
        cur_name = Path(cur_dir).name
        ignored = [n for n in names if n.startswith(DEV_DATA_PREFIXES)]
        if cur_name == "dialogues":
            ignored.extend(n for n in names if n in LEGACY_DIALOGUES)
        return ignored

    shutil.copytree(WEB_ROOT / "data", WWW / "data", ignore=ignore_dev_data)

    # Copy assets excluding dev-only folders (_raw, _rejected), dead legacy terrains, & unreferenced buildings!
    UNUSED_TERRAIN = {
        "terrain_plate_hub.png", "terrain_plate_hub_v7.png", "terrain_plate_hub_v8.png",
        "terrain_plate_kota_v8.png", "terrain_plate_kota_v16.png", "terrain_plate_v1.png",
        "guide_hub.png", "guide_masks", "swatches"
    }
    UNUSED_BUILDINGS = {
        "bld_game_center_v4.png",
        "bld_dekor_creative_hub.png", "bld_dekor_graha.png", "bld_dekor_resto_kota.png",
        "bld_dekor_butik_kota.png", "bld_dekor_toko_buku.png", "bld_dekor_barber.png",
        "bld_dekor_kafe.png", "bld_dekor_tech_mart.png", "bld_dekor_ramen.png",
        "bld_dekor_bakery.png", "bld_dekor_apotek.png",
        "bld_blok_ruko_kuliner.png", "bld_blok_ruko_warna.png",
        "bld_blok_ruko_heritage.png", "bld_blok_ruko_niaga.png",
        "bld_blok_ruko_gaya_hidup.png"
    }
    UNUSED_PROPS = {"prop_bench.png", "prop_bush.png", "prop_trashcan.png"}
    def ignore_dev(cur_dir, names):
        cur_name = Path(cur_dir).name
        ignored = [n for n in names if n in ("_raw", "_rejected", "__pycache__")]
        if cur_name == "terrain":
            ignored.extend(n for n in names if n in UNUSED_TERRAIN)
        elif cur_name == "buildings":
            ignored.extend(n for n in names if n in UNUSED_BUILDINGS)
        elif cur_name == "props":
            ignored.extend(n for n in names if n in UNUSED_PROPS)
        return ignored

    shutil.copytree(WEB_ROOT / "assets", WWW / "assets", ignore=ignore_dev)

    # Copy mobile-src overlay into www/mobile/
    shutil.copytree(MOBILE_SRC, WWW / "mobile")


def optimize_stories_and_portraits():
    """Convert heavy anime PNGs (stories & portraits) to crisp WebP inside www/ ONLY."""
    saved_bytes = 0
    converted = 0

    targets = [
        (WWW / "assets" / "stories", 85, False),
        (WWW / "assets" / "portraits", 86, True),
        (WWW / "assets" / "backgrounds", 88, False),
    ]
    for folder, quality, keep_alpha in targets:
        if not folder.exists():
            continue
        for png_path in folder.rglob("*.png"):
            orig_size = png_path.stat().st_size
            webp_path = png_path.with_suffix(".webp")
            with Image.open(png_path) as im:
                if keep_alpha:
                    im = im.convert("RGBA")
                else:
                    im = im.convert("RGB")
                im.save(webp_path, "WEBP", quality=quality, method=5)
            new_size = webp_path.stat().st_size
            png_path.unlink()
            saved_bytes += (orig_size - new_size)
            converted += 1

    # Also losslessly compress active exterior terrain plates (PNG -> Lossless WebP) inside www/ ONLY!
    terrain_dir = WWW / "assets" / "terrain"
    if terrain_dir.exists():
        for png_path in terrain_dir.glob("terrain_plate_*.png"):
            orig_size = png_path.stat().st_size
            webp_path = png_path.with_suffix(".webp")
            with Image.open(png_path) as im:
                im.convert("RGB").save(webp_path, "WEBP", lossless=True, method=4)
            new_size = webp_path.stat().st_size
            png_path.unlink()
            saved_bytes += (orig_size - new_size)
            converted += 1

    # Update any remaining story/portrait/background/terrain .png refs to .webp inside www/ ONLY
    pat_path = re.compile(r"(assets/(?:stories|portraits|backgrounds|terrain)/[^\"'`\s?]+)\.png\b")
    pat_expr = re.compile(r"(_\$\{expr\})\.png\b")
    pat_fb = re.compile(r"replace\('_f\.png',\s*'_m\.png'\)")
    pat_inc = re.compile(r"includes\('_f\.png'\)")

    text_files = (
        list((WWW / "src").rglob("*.js"))
        + list((WWW / "data").rglob("*.json"))
        + [WWW / "assets" / "asset-manifest.json"]
    )
    for fp in text_files:
        if not fp.exists():
            continue
        raw = fp.read_text(encoding="utf-8")
        nxt = pat_path.sub(r"\1.webp", raw)
        nxt = pat_expr.sub(r"\1.webp", nxt)
        nxt = pat_fb.sub("replace('_f.webp', '_m.webp')", nxt)
        nxt = pat_inc.sub("includes('_f.webp')", nxt)
        if nxt != raw:
            fp.write_text(nxt, encoding="utf-8")

    print(f"Optimized {converted} story/portrait PNGs -> WebP (saved {saved_bytes / (1024 * 1024):.2f} MB!)")


def patch_player_for_joystick():
    """Inject analog virtual joystick reading into www/src/game/player.js cleanly."""
    p_file = WWW / "src" / "game" / "player.js"
    src = p_file.read_text(encoding="utf-8")

    target = """    const up = this.cursors.up.isDown || this.wasd.up.isDown;
    const down = this.cursors.down.isDown || this.wasd.down.isDown;
    const left = this.cursors.left.isDown || this.wasd.left.isDown;
    const right = this.cursors.right.isDown || this.wasd.right.isDown;
    const hasManual = up || down || left || right;"""

    replacement = """    const up = this.cursors.up.isDown || this.wasd.up.isDown;
    const down = this.cursors.down.isDown || this.wasd.down.isDown;
    const left = this.cursors.left.isDown || this.wasd.left.isDown;
    const right = this.cursors.right.isDown || this.wasd.right.isDown;
    const joy = window.__LJ_MOBILE_INPUT__;
    const hasJoy = Boolean(joy && joy.active && (Math.abs(joy.dx) > 0.05 || Math.abs(joy.dy) > 0.05));
    const hasManual = up || down || left || right || hasJoy;"""

    assert target in src, "Failed to find manual input block in player.js"
    src = src.replace(target, replacement, 1)

    target_vel = """      this.vx = 0;
      this.vy = 0;
      if (left) { this.vx = -effSpeed; this.facing = 'left'; }
      if (right) { this.vx = effSpeed; this.facing = 'right'; }
      if (up) { this.vy = -effSpeed; this.facing = 'up'; }
      if (down) { this.vy = effSpeed; this.facing = 'down'; }

      if (this.vx !== 0 && this.vy !== 0) {
        const factor = 1 / Math.SQRT2;
        this.vx *= factor;
        this.vy *= factor;
      }"""

    replacement_vel = """      this.vx = 0;
      this.vy = 0;
      if (hasJoy && !(up || down || left || right)) {
        this.vx = joy.dx * effSpeed;
        this.vy = joy.dy * effSpeed;
        if (Math.abs(joy.dx) >= Math.abs(joy.dy)) {
          this.facing = joy.dx >= 0 ? 'right' : 'left';
        } else {
          this.facing = joy.dy >= 0 ? 'down' : 'up';
        }
      } else {
        if (left) { this.vx = -effSpeed; this.facing = 'left'; }
        if (right) { this.vx = effSpeed; this.facing = 'right'; }
        if (up) { this.vy = -effSpeed; this.facing = 'up'; }
        if (down) { this.vy = effSpeed; this.facing = 'down'; }

        if (this.vx !== 0 && this.vy !== 0) {
          const factor = 1 / Math.SQRT2;
          this.vx *= factor;
          this.vy *= factor;
        }
      }"""

    assert target_vel in src, "Failed to find velocity block in player.js"
    src = src.replace(target_vel, replacement_vel, 1)
    p_file.write_text(src, encoding="utf-8")
    print("Patched www/src/game/player.js with smooth 360-deg virtual analog joystick support.")


def patch_index_html():
    """Update www/index.html for mobile viewport-fit=cover + Capacitor mobile CSS/JS."""
    idx = WWW / "index.html"
    html = idx.read_text(encoding="utf-8")

    # Lock viewport nicely for Android fullscreen landscape (no zoom, notch safe area)
    html = html.replace(
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">'
    )

    # Inject fullscreen flag BEFORE module main.js + mobile stylesheet right after tokens.css
    html = re.sub(
        r'(<link rel="stylesheet" href="src/ui/tokens\.css[^"]*">)',
        r'<script>window.__LJ_MOBILE_FULLSCREEN__ = true;</script>\n  \1\n  <link rel="stylesheet" href="mobile/mobile-controls.css">',
        html,
        count=1,
    )

    # Inject mobile-bridge.js right after main.js
    html = html.replace(
        "</body>",
        '  <script src="mobile/mobile-bridge.js"></script>\n</body>'
    )

    idx.write_text(html, encoding="utf-8")
    print("Patched www/index.html with mobile landscape viewport & touch controls.")


def main():
    assert WEB_ROOT.exists(), f"Web game directory not found: {WEB_ROOT}"
    clean_and_copy()
    optimize_stories_and_portraits()
    patch_player_for_joystick()
    patch_index_html()

    # Report total final bundle size
    total = sum(f.stat().st_size for f in WWW.rglob("*") if f.is_file())
    print(f"SYNC COMPLETE! Final offline www/ bundle size: {total / (1024 * 1024):.2f} MB")


if __name__ == "__main__":
    main()
