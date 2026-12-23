"""Yonghwa station of the Samcheok marine cable car. python3 scripts/blender/gen_hero_samcheok_yonghwa_cablecar.py

Local +X looks along the ropes to Jangho station, whose generator holds the shared parts.
"""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_samcheok_jangho_cablecar import cablecar

if __name__ == '__main__':
    kit = cablecar('samcheok-yonghwa-cablecar', 'c9583d', 14, 6.2, ((19, -2.6, 'e6b43c'), (205.5, 2.6, 'd8543c')), 42)
    print(kit.tris())
    kit.export()
