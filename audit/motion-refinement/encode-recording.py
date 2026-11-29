from PIL import Image
from pathlib import Path
p=Path('D:/Scholera/audit/motion-refinement/evidence');frames=[Image.open(f).convert('RGB') for f in sorted((p/'frames').glob('*.png'))];frames[0].save(p/'accordion-motion.webp',save_all=True,append_images=frames[1:],duration=90,loop=0,quality=85);print('24 frames encoded; playback cadence illustrative.')
