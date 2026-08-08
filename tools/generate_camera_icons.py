from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FILES = {
    1: "resource_packs/tp_addon/textures/items/controle_auto.png",
    2: "resource_packs/tp_addon/textures/items/controle_bola.png",
    3: "resource_packs/tp_addon/textures/items/controle_jogador.png",
    4: "resource_packs/tp_addon/textures/items/controle_torcida.png",
    5: "resource_packs/tp_addon/textures/items/controle_gol.png",
    6: "resource_packs/tp_addon/textures/items/controle_lateral.png",
    7: "resource_packs/tp_addon/textures/items/controle_normal.png",
    8: "resource_packs/tp_addon/textures/items/controle_pregame.png",
}

BACKGROUNDS = {
    1: (45, 105, 210, 255),    # azul
    2: (45, 155, 65, 255),     # verde
    3: (235, 205, 45, 255),    # amarelo
    4: (120, 55, 175, 255),    # roxo
    5: (120, 55, 175, 255),    # roxo
    6: (120, 55, 175, 255),    # roxo
    7: (255, 255, 255, 255),   # branco
    8: (125, 75, 35, 255),     # marrom
}

TEXT_COLORS = {
    1: (255, 255, 255, 255),
    2: (255, 255, 255, 255),
    3: (25, 25, 25, 255),
    4: (255, 255, 255, 255),
    5: (255, 255, 255, 255),
    6: (255, 255, 255, 255),
    7: (25, 25, 25, 255),
    8: (255, 255, 255, 255),
}


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf"),
        Path("C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/segoeuib.ttf"),
        Path("C:/Windows/Fonts/segoeui.ttf"),
    ]

    for path in candidates:
        if path.exists():
            return ImageFont.truetype(str(path), size)

    return ImageFont.load_default()


def render_icon(number: int) -> Image.Image:
    background = BACKGROUNDS[number]
    text_color = TEXT_COLORS[number]
    canvas = Image.new("RGBA", (32, 32), background)
    draw = ImageDraw.Draw(canvas)
    font = load_font(24)
    text = str(number)
    bbox = draw.textbbox((0, 0), text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x = (32 - text_w) // 2 - bbox[0]
    y = (32 - text_h) // 2 - bbox[1]
    draw.text((x, y), text, fill=text_color, font=font)
    return canvas.resize((16, 16), Image.Resampling.NEAREST)


def main() -> None:
    root = Path(__file__).resolve().parents[1]

    for number, rel_path in FILES.items():
        path = root / rel_path
        render_icon(number).save(path)
        print(f"saved {path}")


if __name__ == "__main__":
    main()
