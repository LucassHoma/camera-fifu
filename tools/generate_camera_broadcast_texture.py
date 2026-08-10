"""Instala a textura da câmera (Blockbench) no bloco tp:camera_broadcast."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "resource_packs/tp_addon/textures/blocks/camera_broadcast.png"
MODEL_UV = 128

SOURCES = [
    Path.home() / "Downloads" / "texture.png",
    Path(
        r"C:\Users\Usuario\.cursor\projects\c-Transmissao-Profissional\assets\c__Users_Usuario_AppData_Roaming_Cursor_User_workspaceStorage_be537e81552bae58e693dc917abc9a5e_images_image-cd54a96f-d3f8-43d8-bac0-d28c33612894.png"
    ),
]


def pick_source() -> Path:
    for path in SOURCES:
        if path.is_file():
            return path
    raise SystemExit("Textura não encontrada. Exporte texture.png do Blockbench para Downloads.")


def main() -> None:
    source = pick_source()
    image = Image.open(source).convert("RGBA")

    if image.size != (MODEL_UV, MODEL_UV):
        image = image.resize((MODEL_UV, MODEL_UV), Image.Resampling.NEAREST)

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    image.save(TARGET)
    print(f"saved {TARGET} from {source} ({MODEL_UV}x{MODEL_UV})")


if __name__ == "__main__":
    main()
