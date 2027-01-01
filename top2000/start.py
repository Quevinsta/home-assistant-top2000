import json
import os
from pathlib import Path
from reveal import configured_year

# Lees de instellingen van Home Assistant.
instellingen = json.loads(Path('/data/options.json').read_text())
map_data = Path('/share/top2000_beta')
map_data.mkdir(parents=True, exist_ok=True)
os.environ['TOP2000_YEAR'] = str(configured_year(instellingen))
os.environ['TOP2000_DATA_DIR'] = str(map_data)
os.execvp('python', ['python', '-u', '/app/app.py'])

