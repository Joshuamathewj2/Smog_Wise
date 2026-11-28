"""
SmogWise Demo Video Assembler v2 (1080p + ElevenLabs Chris Narration)

Takes fresh 1920x1080 live captures of the updated SmogWise UI from demo/frames-v2/,
synthesizes natural founder-style narration via ElevenLabs (Chris: iP95p4xoKVk53GoZ742B),
renders crisp 1920x1080 title/metrics cards matching the updated dark-slate & emerald UI,
syncs each visual clip tightly to its exact ElevenLabs audio duration with smooth transitions,
normalizes loudness with FFmpeg loudnorm (-16 LUFS), and outputs demo/smogwise-demo-v2.mp4.
"""

import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DEMO_DIR = ROOT / "demo"
FRAMES_DIR = DEMO_DIR / "frames-v2"
AUDIO_DIR = DEMO_DIR / "audio-v2"
CLIPS_DIR = DEMO_DIR / "clips-v2"
OUT_VIDEO = DEMO_DIR / "smogwise-demo-v2.mp4"

W, H = 1920, 1080
FPS = 30

# ElevenLabs Voice Config (Chris — Conversational / Down-to-Earth)
ELEVENLABS_VOICE_ID = "iP95p4xoKVk53GoZ742B"
ELEVENLABS_MODEL_ID = "eleven_multilingual_v2"
ELEVENLABS_VOICE_SETTINGS = {
    "stability": 0.48,
    "similarity_boost": 0.78,
    "style": 0.15,
    "speed": 1.05,
}


def load_env_value(key: str) -> str:
    """Read key from environment, .env.local, or .env without ever printing it."""
    val = os.environ.get(key, "").strip()
    if val:
        return val
    for fname in (".env.local", ".env"):
        p = ROOT / fname
        if not p.exists():
            continue
        for raw_line in p.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == key:
                return v.strip().strip('"').strip("'")
    return ""


def load_font(size: int, bold: bool = False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for c in candidates:
        if os.path.exists(c):
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font, max_w: int) -> list[str]:
    words = text.split()
    lines, cur = [], []
    for w in words:
        test = " ".join(cur + [w])
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_w or not cur:
            cur.append(w)
        else:
            lines.append(" ".join(cur))
            cur = [w]
    if cur:
        lines.append(" ".join(cur))
    return lines


def make_slide_card(
    badge: str,
    title: str,
    subtitle: str,
    bullets: list[str],
    stats: list[tuple[str, str]] | None,
    out_path: Path,
):
    """Render a crisp 1920x1080 brand card matching the updated SmogWise dark-slate + emerald UI."""
    # Deep slate sidebar-inspired canvas (#0B1C22) with clean white surface card (#F8FAFC)
    img = Image.new("RGB", (W, H), (11, 28, 34))
    draw = ImageDraw.Draw(img)

    # Top emerald accent bar (#15803D -> #10B981)
    draw.rectangle([0, 0, W, 12], fill=(16, 185, 129))

    # Left subtle dark sidebar rail echo
    draw.rectangle([0, 12, 88, H], fill=(15, 34, 42))
    # Brand leaf badge in left rail
    draw.rounded_rectangle([20, 44, 68, 92], radius=12, fill=(21, 128, 61))
    font_logo = load_font(22, bold=True)
    draw.text((34, 54), "S", font=font_logo, fill=(236, 253, 245))

    # Main crisp white card
    card_l, card_t, card_r, card_b = 148, 80, W - 96, H - 80
    draw.rounded_rectangle([card_l, card_t, card_r, card_b], radius=28, fill=(250, 252, 251))

    font_badge = load_font(24, bold=True)
    font_title = load_font(58, bold=True)
    font_sub = load_font(30, bold=False)
    font_bullet = load_font(30, bold=False)
    font_stat_val = load_font(44, bold=True)
    font_stat_lbl = load_font(22, bold=False)
    font_footer = load_font(22, bold=False)

    # Pill badge
    badge_bbox = draw.textbbox((0, 0), badge, font=font_badge)
    badge_w = (badge_bbox[2] - badge_bbox[0]) + 56
    draw.rounded_rectangle([card_l + 68, card_t + 56, card_l + 68 + badge_w, card_t + 108], radius=24, fill=(209, 250, 229))
    draw.ellipse([card_l + 90, card_t + 75, card_l + 104, card_t + 89], fill=(16, 185, 129))
    draw.text((card_l + 116, card_t + 66), badge, font=font_badge, fill=(6, 95, 70))

    max_text_w = (card_r - card_l) - 136
    y = card_t + 144
    for line in wrap_text(draw, title, font_title, max_text_w):
        draw.text((card_l + 68, y), line, font=font_title, fill=(15, 23, 42))
        y += 70

    y += 14
    for line in wrap_text(draw, subtitle, font_sub, max_text_w):
        draw.text((card_l + 68, y), line, font=font_sub, fill=(71, 85, 105))
        y += 42

    if stats:
        y += 28
        gap = 28
        tile_w = (max_text_w - gap * (len(stats) - 1)) // len(stats)
        tile_h = 132
        for idx, (val, lbl) in enumerate(stats):
            tx = card_l + 68 + idx * (tile_w + gap)
            draw.rounded_rectangle([tx, y, tx + tile_w, y + tile_h], radius=18, fill=(241, 245, 249), outline=(226, 232, 240), width=2)
            draw.text((tx + 28, y + 20), val, font=font_stat_val, fill=(6, 95, 70))
            draw.text((tx + 28, y + 82), lbl, font=font_stat_lbl, fill=(71, 85, 105))
        y += tile_h + 32
    else:
        y += 32

    for b in bullets:
        draw.ellipse([card_l + 74, y + 12, card_l + 88, y + 26], fill=(21, 128, 61))
        for line in wrap_text(draw, b, font_bullet, max_text_w - 46):
            draw.text((card_l + 108, y), line, font=font_bullet, fill=(30, 41, 59))
            y += 42
        y += 14

    # Footer
    draw.line([(card_l + 68, card_b - 86), (card_r - 68, card_b - 86)], fill=(226, 232, 240), width=2)
    draw.text(
        (card_l + 68, card_b - 64),
        "SmogWise  ·  Air Quality Intelligence & GenAI Daily Smog Co-Pilot  ·  Deterministic Impact Engine",
        font=font_footer,
        fill=(100, 116, 139),
    )
    img.save(out_path)


def compose_ui_frame(raw_png: Path, step_pill: str, caption: str, out_path: Path):
    """Preserve native crisp 1920x1080 UI capture and add a sleek floating lower-third pill."""
    shot = Image.open(raw_png).convert("RGBA")
    if shot.size != (W, H):
        shot = shot.resize((W, H), Image.Resampling.LANCZOS)

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    font_pill = load_font(21, bold=True)
    font_cap = load_font(23, bold=False)

    # Compact frosted dark-slate floating banner at bottom-right/center (never covers sidebar)
    bar_l, bar_r = 286, W - 40
    bar_h = 68
    bar_t, bar_b = H - bar_h - 24, H - 24

    draw.rounded_rectangle(
        [bar_l, bar_t, bar_r, bar_b],
        radius=16,
        fill=(11, 28, 34, 224),
        outline=(30, 64, 58, 220),
        width=2,
    )

    # Emerald step badge inside banner
    pb = draw.textbbox((0, 0), step_pill, font=font_pill)
    pw = (pb[2] - pb[0]) + 34
    draw.rounded_rectangle([bar_l + 14, bar_t + 14, bar_l + 14 + pw, bar_b - 14], radius=10, fill=(21, 128, 61, 255))
    draw.text((bar_l + 31, bar_t + 20), step_pill, font=font_pill, fill=(236, 253, 245, 255))

    # Crisp single-line caption
    cap_x = bar_l + 14 + pw + 22
    draw.text((cap_x, bar_t + 19), caption, font=font_cap, fill=(241, 245, 249, 255))

    combined = Image.alpha_composite(shot, overlay).convert("RGB")
    combined.save(out_path)


def synthesize_elevenlabs(text: str, out_mp3: Path, api_key: str) -> None:
    """Synthesize narration via ElevenLabs Chris voice, caching by content hash."""
    sig_payload = json.dumps(
        {
            "voice_id": ELEVENLABS_VOICE_ID,
            "model_id": ELEVENLABS_MODEL_ID,
            "voice_settings": ELEVENLABS_VOICE_SETTINGS,
            "text": text,
        },
        sort_keys=True,
    )
    sig = hashlib.sha256(sig_payload.encode("utf-8")).hexdigest()[:16]
    sig_file = out_mp3.with_suffix(".sha256")
    if out_mp3.exists() and sig_file.exists() and sig_file.read_text(encoding="utf-8").strip() == sig:
        return

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128"
    payload = json.dumps(
        {
            "text": text,
            "model_id": ELEVENLABS_MODEL_ID,
            "voice_settings": ELEVENLABS_VOICE_SETTINGS,
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            audio_bytes = resp.read()
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"ElevenLabs API error HTTP {e.code}: {err_body}") from None

    out_mp3.write_bytes(audio_bytes)
    sig_file.write_text(sig, encoding="utf-8")


def get_audio_duration(ffmpeg_exe: str, audio_path: Path) -> float:
    """Measure exact MP3 duration using FFmpeg (no separate ffprobe binary needed)."""
    proc = subprocess.run(
        [ffmpeg_exe, "-i", str(audio_path), "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=False,
    )
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", proc.stderr)
    if not m:
        raise RuntimeError(f"Could not parse audio duration for {audio_path}")
    hrs, mins, secs = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return hrs * 3600 + mins * 60 + secs


def main():
    api_key = load_env_value("ELEVENLABS_API_KEY")
    if not api_key:
        print("ERROR: ELEVENLABS_API_KEY is not set in environment or .env.local.", file=sys.stderr)
        sys.exit(1)
    if len(api_key) != 51:
        print(
            f"ERROR: ELEVENLABS_API_KEY must be 51 characters (current length: {len(api_key)}). "
            "Update ELEVENLABS_API_KEY in .env.local and re-run.",
            file=sys.stderr,
        )
        sys.exit(1)

    DEMO_DIR.mkdir(parents=True, exist_ok=True)
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    CLIPS_DIR.mkdir(parents=True, exist_ok=True)

    # Build crisp 1080p narrative cards
    make_slide_card(
        badge="01 · THE PROBLEM & HOOK",
        title="SmogWise: Turning Severe Smog Into Clear Daily Decisions",
        subtitle="AQI apps show a number. SmogWise builds a personalized family plan — and proves what each choice is worth.",
        stats=[
            ("4.2M / yr", "WHO ambient air pollution deaths"),
            ("241 US AQI", "Live Delhi capture during demo"),
            ("1.4s", "Live Gemini 3.1 Flash-Lite plan"),
        ],
        bullets=[
            "Every winter, millions of families stare at red AQI numbers asking: okay — what do we actually do today?",
            "SmogWise fuses live Open-Meteo AQ, a 60-second privacy-first profile, Zod-validated GenAI, and a deterministic Impact Engine.",
        ],
        out_path=FRAMES_DIR / "card_01_hook.png",
    )

    make_slide_card(
        badge="08 · ARCHITECTURE & VERIFIED EVALS",
        title="Real Measurements — Zero Fabricated Claims",
        subtitle="The LLM proposes personalized habits. The Deterministic Impact Engine computes every single number.",
        stats=[
            ("20 / 20", "Zod-validated JSON plans"),
            ("1.4s / 6.13s", "Gemini live / local median"),
            ("10 / 10", "Automated safety guardrails"),
        ],
        bullets=[
            "Live Open-Meteo AQ data freshness verified under 60 minutes with source + UTC timestamp on every reading.",
            "Strict medical guardrails refuse diagnoses and folk remedies, referring respiratory symptoms to a doctor.",
            "20 automated Vitest unit & API contract tests passing; zero user accounts; localStorage-only family profile.",
        ],
        out_path=FRAMES_DIR / "card_08_metrics.png",
    )

    make_slide_card(
        badge="09 · VISION & NEXT STEPS",
        title="Smog is Seasonal. Decisions are Daily.",
        subtitle="From household clarity to neighborhood collective action — making the healthy choice the easy choice.",
        stats=[
            ("Next.js 14", "TypeScript + Tailwind + AI SDK"),
            ("Zero Keys", "Open-Meteo live AQ + geocoding"),
            ("< 5 Steps", "Clone, env, install, run locally"),
        ],
        bullets=[
            "Next on the roadmap: verified RWA colony boards, Hindi and regional language plans, and offline PWA mode.",
            "SmogWise turns air-quality anxiety into measurable daily action — for families and entire neighborhoods.",
        ],
        out_path=FRAMES_DIR / "card_09_outro.png",
    )

    # Narration script following strict phonetic & founder-style pacing rules:
    # - "Open-Met-ee-oh" instead of "Open-Meteo"
    # - "Zod-validated" spelled cleanly
    # - "20 out of 20" instead of "20/20"
    # - Ellipses (...) and em-dashes (—) for natural conversational cadence
    scenes = [
        {
            "id": "01_hook",
            "type": "card",
            "img": FRAMES_DIR / "card_01_hook.png",
            "narration": (
                "Every winter, severe smog shuts down schools across Delhi and northern India... "
                "and millions of parents stare at a red AQI app asking one question — okay, what do we actually do today? "
                "According to the World Health Organization, ambient air pollution is linked to 4.2 million premature deaths every year. "
                "AQI apps show you a number... SmogWise gives your family a personalized daily plan — and proves what each choice is worth."
            ),
        },
        {
            "id": "02_dashboard_hero",
            "type": "shot",
            "img": FRAMES_DIR / "01_dashboard_hero.png",
            "pill": "LIVE DASHBOARD",
            "caption": "Updated dark-slate sidebar, real-time Delhi US AQI 241, PM2.5 231 µg/m³, and cleanest daytime window.",
            "narration": (
                "Let's jump right into the updated SmogWise dashboard. "
                "On the left, a clean navigation sidebar jumps straight between Dashboard, Forecast, Compare Cities, and your Family Plan... "
                "while the live topbar streams real-time readings from the zero-key Open-Met-ee-oh Air Quality API. "
                "Right now, Delhi is sitting at a US AQI of 241 — Very Unhealthy — with PM 2.5 at 231 micrograms per cubic meter, "
                "alongside the exact source, UTC timestamp, and today's cleanest daytime window from 2 to 4 PM."
            ),
        },
        {
            "id": "03_forecast_compare",
            "type": "shot",
            "img": FRAMES_DIR / "02_forecast_compare.png",
            "pill": "24-HOUR CURVE",
            "caption": "Interactive Hourly PM2.5 Dispersion Curve + Compare Cities live benchmark table.",
            "narration": (
                "Scroll down, and you see today's 24-hour PM 2.5 dispersion curve... "
                "pinpointing exactly when afternoon mixing clears the air and when evening inversion spikes above 250. "
                "Right below that, the new Compare Cities table benchmarks Delhi live against Gurugram, Noida, Bengaluru, and Lahore — "
                "so families and commuters can switch cities with a single click."
            ),
        },
        {
            "id": "04_profile",
            "type": "shot",
            "img": FRAMES_DIR / "03_family_profile.png",
            "pill": "FAMILY PROFILE",
            "caption": "60-second privacy-first profile stored only in browser localStorage — zero accounts or tracking.",
            "narration": (
                "Next — personalization in under 60 seconds, with zero accounts or tracking. "
                "Everything stays strictly in browser local storage. "
                "Here we set up a realistic Delhi household... two adults, one 6-year-old child, a 12-kilometer car commute, "
                "a drafty apartment without a commercial purifier, and a medium budget — then click Build My Daily Smog Plan."
            ),
        },
        {
            "id": "05_gemini_plan",
            "type": "shot",
            "img": FRAMES_DIR / "04_gemini_plan.png",
            "pill": "LIVE GEMINI PLAN",
            "caption": "Zod-validated 3-part plan generated live in 1.4s via Gemini 3.1 Flash-Lite — timed to Delhi's hourly curve.",
            "narration": (
                "In just 1.4 seconds on Gemini 3.1 Flash-Lite... SmogWise generates a structured, Zod-validated three-part plan "
                "grounded directly in today's Open-Met-ee-oh curve. "
                "Part one schedules outdoor errands inside the 2 to 4 PM window with fitted N95 guidance. "
                "Part two tailors indoor air hacks for a drafty flat — like a DIY box-fan MERV-13 filter and noon wet-mopping. "
                "And part three proposes practical sustainable swaps."
            ),
        },
        {
            "id": "06_impact_ledger",
            "type": "shot",
            "img": FRAMES_DIR / "05_impact_ledger_top.png",
            "pill": "IMPACT LEDGER",
            "caption": "Toggling Car → Metro updates the Deterministic Impact Engine live: −3.62 kg CO₂, −50.8 µg PM2.5, ₹120/day.",
            "narration": (
                "Now — here is the wow moment. "
                "Toggle the 12-kilometer car-to-metro commute swap... and watch the live Impact Ledger flip instantly: "
                "3.62 kilograms of CO2 saved today — nearly 80 kilograms over a winter month... "
                "50.8 micrograms of road-corridor PM 2.5 exposure avoided... "
                "and 120 rupees net saved per day after estimated metro fare."
            ),
        },
        {
            "id": "07_formula",
            "type": "shot",
            "img": FRAMES_DIR / "05b_swap_formula.png",
            "pill": "ZERO LLM MATH",
            "caption": "Expanded Deterministic Impact Formula cites UK DEFRA GHG factors, US EPA inhalation rates, and sensitivity notes.",
            "narration": (
                "And here's the key architectural rule — the LLM never computes a single number. "
                "Click How we calculate on any swap, and SmogWise reveals the exact deterministic formula, constants, and citations "
                "from UK DEFRA transport factors and the US EPA Exposure Factors Handbook... complete with an honest regional sensitivity note."
            ),
        },
        {
            "id": "08_chat_colony",
            "type": "shot",
            "img": FRAMES_DIR / "06_chat_live.png",
            "pill": "CO-PILOT & COLONY",
            "caption": "Grounded follow-up chat with medical guardrails + Neighborhood & Colony Smog Action Wall.",
            "narration": (
                "Need to double-check a real-world question? Ask the co-pilot — Is it safe for my 6-year-old to play outside at 4 PM? "
                "SmogWise cites the exact live Open-Met-ee-oh reading, advises keeping play indoors today, refuses folk remedies, "
                "and includes a clear not-medical-advice pediatrician reminder. "
                "Right underneath, the Neighborhood and Colony Action Wall turns individual habits into shared school carpools and filter group-buys."
            ),
        },
        {
            "id": "09_metrics",
            "type": "card",
            "img": FRAMES_DIR / "card_08_metrics.png",
            "narration": (
                "Every claim behind SmogWise is backed by real evaluation data... "
                "20 out of 20 structured plans passed strict Zod-validated schema checks. "
                "Live Gemini plans return in 1.4 seconds — and even our local offline fallback runs at a 6.13 second median. "
                "Plus, 10 out of 10 automated safety guardrail checks and 20 Vitest unit and contract tests pass cleanly."
            ),
        },
        {
            "id": "10_outro",
            "type": "card",
            "img": FRAMES_DIR / "card_09_outro.png",
            "narration": (
                "AQI apps inform... SmogWise acts — and proves the impact. "
                "Smog is seasonal, but family decisions are daily. "
                "With SmogWise, the healthy choice is finally the easy choice. Thanks for watching."
            ),
        },
    ]

    # Verify all required screenshots exist before calling ElevenLabs API
    missing = [str(s["img"]) for s in scenes if not s["img"].exists()]
    if missing:
        print(f"ERROR: Missing scene image(s): {missing}", file=sys.stderr)
        sys.exit(1)

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    clip_paths: list[Path] = []
    total_sec = 0.0

    for idx, sc in enumerate(scenes):
        frame_png = CLIPS_DIR / f"{sc['id']}_1080p.png"
        if sc["type"] == "card":
            Image.open(sc["img"]).convert("RGB").save(frame_png)
        else:
            compose_ui_frame(sc["img"], sc["pill"], sc["caption"], frame_png)

        mp3_path = AUDIO_DIR / f"{sc['id']}.mp3"
        print(f"[{idx + 1}/{len(scenes)}] Synthesizing ElevenLabs Chris narration for {sc['id']}...")
        synthesize_elevenlabs(sc["narration"], mp3_path, api_key)

        speech_dur = get_audio_duration(ffmpeg, mp3_path)
        pad_tail = 0.45 if idx < len(scenes) - 1 else 0.90
        clip_dur = speech_dur + pad_tail
        total_sec += clip_dur

        clip_mp4 = CLIPS_DIR / f"{sc['id']}.mp4"
        # Subtle smooth fade-in/out + crisp 1080p30 video + padded stereo 44.1kHz audio
        fade_out_start = max(0.0, clip_dur - 0.30)
        vf = f"fade=t=in:st=0:d=0.30,fade=t=out:st={fade_out_start:.2f}:d=0.30"
        af = f"apad=pad_dur={pad_tail:.2f},aresample=44100"

        cmd = [
            ffmpeg,
            "-y",
            "-loop",
            "1",
            "-framerate",
            str(FPS),
            "-i",
            str(frame_png),
            "-i",
            str(mp3_path),
            "-t",
            f"{clip_dur:.3f}",
            "-vf",
            vf,
            "-af",
            af,
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "18",
            "-pix_fmt",
            "yuv420p",
            "-r",
            str(FPS),
            "-c:a",
            "aac",
            "-ar",
            "44100",
            "-ac",
            "2",
            "-b:a",
            "192k",
            str(clip_mp4),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        clip_paths.append(clip_mp4)
        print(f"    -> Rendered {sc['id']} ({speech_dur:.2f}s voice + {pad_tail:.2f}s pace = {clip_dur:.2f}s)")

    concat_list = CLIPS_DIR / "concat.txt"
    concat_list.write_text(
        "\n".join(f"file '{p.as_posix()}'" for p in clip_paths),
        encoding="utf-8",
    )

    print("Merging clips and normalizing audio (-16 LUFS loudnorm) into 1080p MP4...")
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-c:v",
            "copy",
            "-af",
            "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-c:a",
            "aac",
            "-ar",
            "44100",
            "-ac",
            "2",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            str(OUT_VIDEO),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    size_mb = OUT_VIDEO.stat().st_size / (1024 * 1024)
    print(f"SUCCESS: Wrote {OUT_VIDEO} ({total_sec:.1f}s, 1920x1080 @ {FPS}fps, {size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
