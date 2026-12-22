import cairosvg
import os


def convert_svg_to_png(svg_path, png_path, width=256, height=256):
    """
    Convert an SVG file to a PNG file with specified width and height.

    :param svg_path: Path to the input SVG file.
    :param png_path: Path to the output PNG file.
    :param width: Desired width of the output PNG.
    :param height: Desired height of the output PNG.
    """
    if not os.path.exists(svg_path):
        raise FileNotFoundError(f"The SVG file '{svg_path}' does not exist.")

    cairosvg.svg2png(
        url=svg_path,
        write_to=png_path,
        output_width=width,
        output_height=height
    )

main_dir = "static/pieces"

pieces_dirs =  os.listdir(main_dir)

for piece_dir in pieces_dirs:
    pieces = os.listdir(os.path.join(main_dir, piece_dir))
    if pieces[0].endswith('.svg'):
        for piece in pieces:
            svg_path = os.path.join(main_dir, piece_dir, piece)
            png_path = os.path.join(main_dir, piece_dir, piece.replace('.svg', '.png'))
            convert_svg_to_png(svg_path, png_path)