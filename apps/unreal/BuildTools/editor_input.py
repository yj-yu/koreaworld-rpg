"""Lossless storage for editor inputs. Asset hashes refer to decoded bytes."""
import struct
import zlib

HEADER = struct.Struct("<4s4sII")
LIMIT = 256 * 1024 * 1024 + 24


def unpack_input(data, limit=LIMIT):
    if not data.startswith(b"KZP1"):
        return data
    if len(data) <= HEADER.size:
        raise ValueError("Short editor input header")
    _, kind, size, length = HEADER.unpack_from(data)
    if kind not in (b"KWM1", b"KWT1") or not 65536 <= size <= min(LIMIT, limit) or len(data)*10 > size*9 or \
            length != len(data)-HEADER.size:
        raise ValueError("Invalid packed editor input")
    dec = zlib.decompressobj()
    try:
        result = dec.decompress(memoryview(data)[HEADER.size:], size + 1)
    except zlib.error as error:
        raise ValueError("Damaged editor stream") from error
    if not dec.eof or dec.unused_data or dec.unconsumed_tail or len(result) != size or not result.startswith(kind):
        raise ValueError("Invalid editor stream length or type")
    return result


def read_input(path, limit=None):
    if limit is not None and path.stat().st_size > limit:
        raise ValueError("Oversized editor input")
    return unpack_input(path.read_bytes(), LIMIT if limit is None else limit)
