#!/usr/bin/env python3
"""Check or remove embedded metadata in JPEG and PNG files."""

import argparse
from pathlib import Path
import re
import sys
import zlib

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
PNG_IMAGE_CHUNKS = {
    b"IHDR", b"PLTE", b"IDAT", b"IEND", b"tRNS", b"acTL", b"fcTL", b"fdAT",
}
JPEG_SCAN_END = re.compile(rb"\xff+(?=[^\x00\xff\xd0-\xd7])")


def describe_jpeg(marker, payload):
    if marker == 0xFE:
        return "JPEG comment"
    signatures = {
        b"JFIF\0": "JFIF",
        b"Exif\0\0": "EXIF",
        b"http://ns.adobe.com/xap/1.0/\0": "XMP",
        b"ICC_PROFILE\0": "ICC profile",
        b"JP": "JUMBF (possible C2PA)",
        b"Photoshop 3.0\0": "Photoshop resources (may include IPTC)",
        b"Adobe": "Adobe colour transform",
    }
    label = next((name for signature, name in signatures.items()
                  if payload.startswith(signature)), "application data")
    return f"APP{marker - 0xE0} {label}"


def clean_jpeg(data):
    kept = [data[:2]]
    found = []
    pos = 2
    while pos < len(data):
        start = pos
        if data[pos] != 0xFF:
            raise ValueError("Invalid JPEG marker.")
        while pos < len(data) and data[pos] == 0xFF:
            pos += 1
        if pos == len(data):
            break
        marker = data[pos]
        pos += 1
        if marker == 0xD9:
            kept.append(data[start:pos])
            if pos < len(data):
                found.append("data after JPEG end marker")
            return b"".join(kept), found
        length = int.from_bytes(data[pos:pos + 2], "big")
        if marker in (0x00, 0xD8) or 0xD0 <= marker <= 0xD7 or length < 2:
            raise ValueError("Invalid JPEG segment.")
        end = pos + length
        if end > len(data):
            raise ValueError("Truncated JPEG segment.")
        if 0xE0 <= marker <= 0xEF or marker == 0xFE:
            found.append(describe_jpeg(marker, data[pos + 2:end]))
        else:
            kept.append(data[start:end])
        pos = end
        if marker == 0xDA:
            next_marker = JPEG_SCAN_END.search(data, pos)
            if next_marker is None:
                break
            kept.append(data[pos:next_marker.start()])
            pos = next_marker.start()
    raise ValueError("Missing JPEG end marker.")


def clean_png(data):
    kept = [PNG_SIGNATURE]
    found = []
    pos = len(PNG_SIGNATURE)
    while pos + 12 <= len(data):
        size = int.from_bytes(data[pos:pos + 4], "big")
        kind = data[pos + 4:pos + 8]
        end = pos + size + 12
        if end > len(data):
            raise ValueError("Truncated PNG chunk.")
        crc = int.from_bytes(data[end - 4:end], "big")
        if zlib.crc32(data[pos + 4:end - 4]) != crc:
            raise ValueError(f"Bad checksum for PNG chunk {kind!r}.")
        if kind in PNG_IMAGE_CHUNKS or 65 <= kind[0] <= 90:
            kept.append(data[pos:end])
        else:
            label = "caBX (C2PA)" if kind == b"caBX" else kind.decode("ascii")
            found.append(f"PNG {label}")
        pos = end
        if kind == b"IEND":
            if pos < len(data):
                found.append("data after PNG end marker")
            return b"".join(kept), found
    raise ValueError("Missing PNG end marker.")


def inspect(data):
    if data.startswith(b"\xff\xd8"):
        return clean_jpeg(data)
    if data.startswith(PNG_SIGNATURE):
        return clean_png(data)
    raise ValueError("Unsupported format. Use a JPEG or PNG file.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("check", "strip"))
    parser.add_argument("image", type=Path)
    parser.add_argument("--out", type=Path, help="Output path for strip")
    args = parser.parse_args()
    if args.action == "check" and args.out:
        parser.error("--out is only available with strip")

    try:
        cleaned, found = inspect(args.image.read_bytes())
        if args.action == "check":
            for entry in dict.fromkeys(found):
                print(entry)
            if not found:
                print("No removable metadata blocks found.")
            return 0

        target = args.out or args.image.with_name(
            f"{args.image.stem}-clean{args.image.suffix}"
        )
        _, remaining = inspect(cleaned)
        if remaining:
            raise ValueError("Metadata verification failed.")
        with target.open("xb") as output:
            output.write(cleaned)
        print(f"Saved and verified: {target}")
        return 0
    except (OSError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
