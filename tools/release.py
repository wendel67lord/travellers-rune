#!/usr/bin/env python3
"""Make a new version: release.py NAME "note" "note"...  Writes versions/<build>/ and latest.json into the repository folder."""
import hashlib, json, os, shutil, sys
repo, game = os.environ['REPO'], os.environ['GAME']
old = json.load(open(repo + '/latest.json')) if os.path.exists(repo + '/latest.json') else {'build': 0}
build, name, notes = old['build'] + 1, sys.argv[1], sys.argv[2:]
out = f'{repo}/versions/{build}'; os.makedirs(out); src = repo + '/game'; os.makedirs(src, exist_ok=True)
files = []
for f in sorted(os.listdir(game)):
    if not f.endswith(('.js', '.html')): continue
    b = open(f'{game}/{f}', 'rb').read(); open(f'{out}/{f}', 'wb').write(b); open(f'{src}/{f}', 'wb').write(b); files.append({'name': f, 'sha256': hashlib.sha256(b).hexdigest()})
json.dump({'build': build, 'name': name, 'notes': notes}, open(src + '/version.json', 'w'), indent=1)
json.dump({'build': build, 'name': name, 'shell': 1, 'notes': notes, 'files': files}, open(repo + '/latest.json', 'w'), indent=1)
print('version', name, 'build', build, len(files), 'files')
