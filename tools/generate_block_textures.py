from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "resource_packs/tp_addon/textures/blocks"

COLORS = {
    2: {
        "position": (0x2D, 0x9B, 0x41),
        "group": "camera_bola",
    },
    4: {
        "position": (0x78, 0x37, 0xAF),
        "group": "camera_torcida",
        "mira_group": "mira_torcida",
    },
    5: {
        "position": (0x78, 0x37, 0xAF),
        "group": "camera_gol",
        "mira_group": "mira_gol",
    },
    6: {
        "position": (0x78, 0x37, 0xAF),
        "group": "camera_lateral",
        "mira_group": "mira_lateral",
    },
}

BLACK = (0, 0, 0, 255)
WHITE = (255, 255, 255, 255)
DARK_TEXT = (25, 25, 25, 255)

DIGITS = {
    "2": [
        " ### ",
        "#   #",
        "    #",
        "  ## ",
        " #   ",
        "#    ",
        "#####",
    ],
    "4": [
        "   # ",
        "  ## ",
        " # # ",
        "#  # ",
        "#####",
        "   # ",
        "   # ",
    ],
    "5": [
        "#####",
        "#    ",
        "#    ",
        "#### ",
        "    #",
        "#   #",
        " ### ",
    ],
    "6": [
        " ### ",
        "#    ",
        "#    ",
        "#### ",
        "#   #",
        "#   #",
        " ### ",
    ],
}

# Tiny camera body (7x5), drawn near top-left inside the block.
CAMERA_ICON = [
    " #### ",
    "#    #",
    " ###  ",
    "  #   ",
    "  #   ",
]


def lighten(rgb: tuple[int, int, int], amount: float = 0.2) -> tuple[int, int, int]:
    return tuple(int(channel + (255 - channel) * amount) for channel in rgb)


def darken(rgb: tuple[int, int, int], amount: float = 0.15) -> tuple[int, int, int]:
    return tuple(int(channel * (1 - amount)) for channel in rgb)


def new_canvas() -> Image.Image:
    return Image.new("RGBA", (16, 16), (0, 0, 0, 0))


def draw_border(img: Image.Image) -> None:
    px = img.load()
    for x in range(16):
        px[x, 0] = BLACK
        px[x, 15] = BLACK
    for y in range(16):
        px[0, y] = BLACK
        px[15, y] = BLACK


def fill_inner(img: Image.Image, color: tuple[int, int, int]) -> None:
    px = img.load()
    rgba = (*color, 255)
    for y in range(1, 15):
        for x in range(1, 15):
            px[x, y] = rgba


def draw_top_highlight(img: Image.Image, base: tuple[int, int, int]) -> None:
    px = img.load()
    highlight = (*lighten(base, 0.28), 255)
    shadow = (*darken(base, 0.12), 255)
    for x in range(1, 15):
        px[x, 1] = highlight
        px[x, 2] = highlight
        px[x, 13] = shadow
        px[x, 14] = shadow


def blit_pattern(
    img: Image.Image,
    pattern: list[str],
    offset_x: int,
    offset_y: int,
    color: tuple[int, int, int, int],
    marker: str = "#",
) -> None:
    px = img.load()
    for y, row in enumerate(pattern):
        for x, ch in enumerate(row):
            if ch == marker:
                px[offset_x + x, offset_y + y] = color


def draw_digit(img: Image.Image, digit: str, offset_y: int, color: tuple[int, int, int, int]) -> None:
    pattern = DIGITS[digit]
    width = len(pattern[0])
    height = len(pattern)
    offset_x = (16 - width) // 2
    blit_pattern(img, pattern, offset_x, offset_y, color)


def draw_camera_icon(img: Image.Image, base: tuple[int, int, int]) -> None:
    icon_color = (*lighten(base, 0.45), 255)
    lens_color = (*darken(base, 0.35), 255)
    blit_pattern(img, CAMERA_ICON, 2, 2, icon_color)
    px = img.load()
    px[4, 4] = lens_color
    px[5, 4] = lens_color
    px[4, 5] = lens_color
    px[5, 5] = lens_color


def draw_crosshair(img: Image.Image, color: tuple[int, int, int, int]) -> None:
    px = img.load()
    center_x, center_y = 8, 7
    for x in range(4, 12):
        px[x, center_y] = color
    for y in range(3, 11):
        px[center_x, y] = color
    ring = [
        (6, 4),
        (10, 4),
        (6, 10),
        (10, 10),
        (5, 7),
        (11, 7),
        (8, 5),
        (8, 9),
    ]
    for x, y in ring:
        px[x, y] = color


def render_position_block(number: int, base_color: tuple[int, int, int]) -> Image.Image:
    img = new_canvas()
    draw_border(img)
    fill_inner(img, base_color)
    draw_top_highlight(img, base_color)
    draw_camera_icon(img, base_color)
    draw_digit(img, str(number), 7, WHITE)
    return img


def render_aim_block(number: int, base_color: tuple[int, int, int]) -> Image.Image:
    aim_color = lighten(base_color, 0.2)
    img = new_canvas()
    draw_border(img)
    fill_inner(img, aim_color)
    draw_crosshair(img, DARK_TEXT)
    draw_digit(img, str(number), 8, DARK_TEXT)
    return img


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    cam2 = COLORS[2]
    pos2 = cam2["position"]
    render_position_block(2, pos2).save(OUT_DIR / "camera_bola.png")
    print(f"saved {OUT_DIR / 'camera_bola.png'}")

    for number in (4, 5, 6):
        cfg = COLORS[number]
        base = cfg["position"]
        render_position_block(number, base).save(OUT_DIR / f"{cfg['group']}.png")
        render_aim_block(number, base).save(OUT_DIR / f"{cfg['mira_group']}.png")
        print(f"saved {cfg['group']} + {cfg['mira_group']}")


if __name__ == "__main__":
    main()
