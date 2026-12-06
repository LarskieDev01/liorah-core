#!/usr/bin/env python3
"""Reproducible derivation of LIORAH network identity values (ADR-016).

Network magic: first 4 bytes of SHA-256("LIORAH|<chain>|network-magic|<n>") for the
smallest n >= 0 where every byte is >= 0x80, the first byte is 0xF5..0xFF (never a
valid UTF-8 lead byte, as in upstream's rule), and the value differs from known magics.
Extended-key versions: smallest 4-byte version whose Base58Check encoding of a
78-byte BIP32 payload always starts with the requested 4-character prefix.
Standard library only; run with: python3 contrib/liorah/derive-identity.py
"""
import hashlib

B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
KNOWN_MAGICS = {  # verified from source: Bitcoin v32.1, Litecoin, Dogecoin (see ADR-016)
    "f9beb4d9", "0b110907", "1c163f28", "fabfb5da", "0a03cf40",  # Bitcoin main/test3/test4/regtest/default signet
    "fbc0b6db", "fdd2c8f1",                                       # Litecoin main/test
    "c0c0c0c0", "fcc1b7dc",                                       # Dogecoin main/test
}

def magic(chain):
    n = 0
    while True:
        h = hashlib.sha256(f"LIORAH|{chain}|network-magic|{n}".encode()).digest()[:4]
        if all(b >= 0x80 for b in h) and h[0] >= 0xF5 and h.hex() not in KNOWN_MAGICS:
            return n, h.hex()
        n += 1

def b58(num, length):
    s = ""
    while num:
        num, r = divmod(num, 58); s = B58[r] + s
    return s

def b58val(s):
    n = 0
    for c in s:
        n = n * 58 + B58.index(c)
    return n

def ext_version(prefix, length=111):
    """Smallest 4-byte version whose whole range (version || 74 bytes || checksum,
    82 bytes) encodes to `length` Base58 characters starting with `prefix`."""
    shift = 78 * 8
    lo = b58val(prefix) * 58 ** (length - len(prefix))
    hi = (b58val(prefix) + 1) * 58 ** (length - len(prefix))
    v = -(-lo // (1 << shift))
    if v < (1 << 32) and ((v + 1) << shift) <= hi:
        assert b58(v << shift, 0).startswith(prefix) and b58(((v + 1) << shift) - 1, 0).startswith(prefix)
        return f"{v:08X}"
    return None

def lead(version):
    # leading Base58 characters for a 25-byte P2PKH/P2SH payload (1 + 20 + 4)
    lo = version << (24 * 8); hi = ((version + 1) << (24 * 8)) - 1
    return b58(lo, 0)[0] + (".." + b58(hi, 0)[0] if b58(lo, 0)[0] != b58(hi, 0)[0] else "")

if __name__ == "__main__":
    for chain in ("research", "research-regtest"):
        n, m = magic(chain)
        print(f"magic {chain}: n={n} bytes={' '.join('0x'+m[i:i+2] for i in range(0,8,2))}")
    for v in (63, 65, 125, 127, 191, 193):
        print(f"base58 version {v:3d} (0x{v:02x}) -> leading '{lead(v)}'")
    for p in ("xpub", "Rpub", "Rprv"):
        print(f"ext-key prefix {p}: version {ext_version(p)}")
