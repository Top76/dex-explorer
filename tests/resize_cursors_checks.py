"""Guard decoded cursor pixels, orientation and CUR hotspot alignment."""
import argparse
import hashlib
import io
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import zlib

try:
    from PIL import Image
except ImportError:
    Image = None


def decode_rgba(data: bytes):
    if Image is not None:
        img = Image.open(io.BytesIO(data)).convert('RGBA')
        return img.size, img.tobytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    pos = 8
    width = height = bit_depth = color_type = 0
    plte = b''
    trns = b''
    idat = bytearray()
    while pos < len(data):
        length, ctype = struct.unpack('>I4s', data[pos:pos + 8])
        chunk = data[pos + 8:pos + 8 + length]
        pos += 12 + length
        if ctype == b'IHDR':
            width, height, bit_depth, color_type, comp, filt, interlace = struct.unpack('>IIBBBBB', chunk)
            assert bit_depth == 8 and comp == 0 and filt == 0 and interlace == 0
        elif ctype == b'PLTE':
            plte = chunk
        elif ctype == b'tRNS':
            trns = chunk
        elif ctype == b'IDAT':
            idat.extend(chunk)
        elif ctype == b'IEND':
            break
    channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[color_type]
    bpp = channels
    stride = width * bpp
    raw = zlib.decompress(bytes(idat))
    rows = []
    offset = 0
    prev = bytearray(stride)
    for _ in range(height):
        ftype = raw[offset]
        row = bytearray(raw[offset + 1:offset + 1 + stride])
        offset += 1 + stride
        if ftype == 1:
            for i in range(bpp, stride):
                row[i] = (row[i] + row[i - bpp]) & 0xFF
        elif ftype == 2:
            for i in range(stride):
                row[i] = (row[i] + prev[i]) & 0xFF
        elif ftype == 3:
            for i in range(stride):
                a = row[i - bpp] if i >= bpp else 0
                row[i] = (row[i] + ((a + prev[i]) >> 1)) & 0xFF
        elif ftype == 4:
            for i in range(stride):
                a = row[i - bpp] if i >= bpp else 0
                b = prev[i]
                c = prev[i - bpp] if i >= bpp else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                row[i] = (row[i] + pr) & 0xFF
        rows.append(bytes(row))
        prev = row
    out = bytearray()
    for row in rows:
        if color_type == 6:
            out.extend(row)
        elif color_type == 2:
            for i in range(0, stride, 3):
                out.extend((row[i], row[i + 1], row[i + 2], 255))
        elif color_type == 4:
            for i in range(0, stride, 2):
                out.extend((row[i], row[i], row[i], row[i + 1]))
        elif color_type == 0:
            for g in row:
                out.extend((g, g, g, 255))
        elif color_type == 3:
            for idx in row:
                r, g, b = plte[idx * 3:idx * 3 + 3]
                a = trns[idx] if idx < len(trns) else 255
                out.extend((r, g, b, a))
    return (width, height), bytes(out)


def crop_rgba(pixels: bytes, width: int, x0: int, y0: int, x1: int, y1: int) -> bytes:
    out = bytearray()
    for y in range(y0, y1):
        start = (y * width + x0) * 4
        end = (y * width + x1) * 4
        out.extend(pixels[start:end])
    return bytes(out)

cli = argparse.ArgumentParser()
cli.add_argument('--luau', default='luau')
args = cli.parse_args()
root = Path(__file__).resolve().parents[1]
assets = (root / 'studio_assets.lua').read_text()
for direction, digest in [('nwse', '3306219d72cf4e0ce39aa4abe33f03357470d77befed793e1c90927c6564d5be'),
                          ('nesw', '79d7acedc83d45cdfcb396cfa223dc7d4cc8d262b24b5817598796e3c5fb7eac')]:
    key = 'cursor/windows_resize_' + direction + '_32'
    literal = re.findall(r'\["' + key + r'"\] = "([^"\n]*)"', assets)
    assert len(literal) == 1
    raw = bytes(int(n) for n in re.findall(r'\\(\d{3})', literal[0]))
    size, pixels = decode_rgba(raw)
    assert size == (32, 32)
    assert hashlib.sha256(pixels).hexdigest() == digest, direction
    centered = re.findall(r'\["cursor/windows_resize_' + direction + r'_centered"\] = "([^"\n]*)"', assets)
    png = bytes(int(n) for n in re.findall(r'\\(\d{3})', centered[0]))
    nsize, npixels = decode_rgba(png)
    assert nsize == (48, 48) and crop_rgba(npixels, 48, 16, 16, 48, 48) == pixels
lib = (root / 'src/Shared/Lib.lua').read_text()
body = lib[lib.index('\t\tlocal function resizeCursorInfo('):lib.index('\n\t\tlocal function currentMousePosition(')]
body += '''
for _,dir in {"N","S","V","E","W","H","NE","SW","NW","SE"} do
 local key,rotation,size,x,y=resizeCursorInfo(dir)
 if #dir==2 then
  local diagonal=(dir=="NE" or dir=="SW") and "nesw" or "nwse"
  assert(key=="cursor/windows_resize_"..diagonal.."_32" and rotation==0 and size==32 and x==8 and y==8,"corner image and original CUR hotspot")
 else
  assert(key:find("cursor/qt_split_",1,true) and x==nil and y==nil,"side cursor remains unchanged")
 end
end
'''
with tempfile.TemporaryDirectory() as folder:
    target = Path(folder) / 'cursors.luau'
    target.write_text(body)
    subprocess.run([args.luau, str(target)], check=True)
print('PASS: original diagonal cursor RGBA, both orientations, native hotspots and unchanged side cursors')
