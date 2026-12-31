"""
Image captchas: a short random text drawn as a distorted PNG.
"""

import base64
import io
import random
import string

from PIL import Image, ImageDraw, ImageFilter, ImageFont

from app.core.config import BASE_DIR
from app.services.verification_codes import save_code


def create_captcha() -> tuple[str, str]:
    """Returns the id of a new captcha and its image as base64 PNG."""
    text = random_string()
    image = generate_image(text)
    return save_code(text), image


def random_string(length: int = 5) -> str:
    return "".join(random.choices(string.ascii_letters + string.digits, k=length))


def generate_image(text: str) -> str:
    width, height = 180, 70
    image = Image.new("RGB", (width, height), color=(255, 255, 255))
    draw = ImageDraw.Draw(image)
    for x in range(width):
        for y in range(height):
            if random.random() < 0.02:
                draw.point(
                    (x, y),
                    fill=(
                        random.randint(200, 255),
                        random.randint(200, 255),
                        random.randint(200, 255),
                    ),
                )
    font_path = BASE_DIR / "dependencies" / "arial.ttf"
    try:
        font = ImageFont.truetype(font_path, 40)
    except Exception:
        font = ImageFont.load_default()

    def random_dark():
        return (random.randint(0, 120), random.randint(0, 120), random.randint(0, 120))

    for _ in range(5):
        start = (random.randint(0, width), random.randint(0, height))
        end = (random.randint(0, width), random.randint(0, height))
        draw.line([start, end], fill=random_dark(), width=2)
    for _ in range(300):
        x = random.randint(0, width)
        y = random.randint(0, height)
        draw.point((x, y), fill=random_dark())
    x_offset = 15
    for char in text:
        char_img = Image.new("RGBA", (50, 70), (255, 255, 255, 0))
        char_draw = ImageDraw.Draw(char_img)
        char_draw.text((10, 5), char, font=font, fill=random_dark())
        rotated = char_img.rotate(
            random.randint(-25, 25), resample=Image.BICUBIC, expand=1
        )
        image.paste(rotated, (x_offset, random.randint(0, 10)), rotated)
        x_offset += 30
    image = image.filter(ImageFilter.GaussianBlur(0.5))
    image = image.filter(ImageFilter.SMOOTH_MORE)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode()
