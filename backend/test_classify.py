import app.main
from app.services import classify_hazard, load_model
from PIL import Image

print("Loading model...")
load_model()

img = Image.new('RGB', (640, 640), color = 'black')
img.save('blank.jpg')

print("Running classification...")
res = classify_hazard('blank.jpg')
print("Classification Result:")
for k, v in res.items():
    print(f"  {k}: {v}")
