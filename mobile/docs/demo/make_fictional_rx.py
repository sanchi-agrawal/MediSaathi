"""Draw a fictional, typed-handwriting style prescription that states each dose explicitly."""
import sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
W, H = 1080, 1440
img = Image.new('RGB', (W, H), (250, 250, 247)); d = ImageDraw.Draw(img)
hand = lambda s: ImageFont.truetype('C:/Windows/Fonts/segoepr.ttf', s)
ink = (35, 45, 110)
d.text((80, 50), 'FICTIONAL DEMO - NOT FOR MEDICAL USE', font=hand(34), fill=(30, 30, 30))
d.line((60, 115, 1020, 115), fill=(30, 30, 30), width=3)
d.text((700, 150), 'Date: 24/07/2025', font=hand(32), fill=(30, 30, 30))
d.text((80, 240), 'Rx', font=hand(64), fill=ink)
lines = [
    ('1.', 'Tab Dolo 650', ['1 tablet twice daily x 5 days', 'Morning and night, after food']),
    ('2.', 'Tab Cetirizine 10 mg', ['1 tablet once daily x 3 days', 'At night']),
    ('3.', 'Cap Omeprazole 20 mg', ['1 capsule once daily x 7 days', 'Morning, before food']),
]
y = 380
for n, name, rest in lines:
    d.text((110, y), n, font=hand(42), fill=ink); d.text((190, y), name, font=hand(46), fill=ink); y += 80
    for r in rest: d.text((240, y), r, font=hand(40), fill=ink); y += 70
    y += 50
d.text((80, 1340), 'Test prescription - no real patient information.', font=hand(28), fill=(30, 30, 30))
img.save(out)
