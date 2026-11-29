from pathlib import Path
import difflib,json,hashlib,subprocess
r=Path('D:/Scholera/audit/motion-refinement');cur=r/'workspace/frontend';orig=r/'original-src';patch=[];manifest=[]
for f in sorted((cur/'src').rglob('*')):
 if not f.is_file():continue
 rel=f.relative_to(cur/'src');o=orig/rel
 if o.exists() and o.read_bytes()==f.read_bytes():continue
 old=o.read_text(encoding='utf-8-sig') if o.exists() else '';new=f.read_text(encoding='utf-8-sig')
 if old==new:continue
 dest='frontend/src/'+rel.as_posix();patch.extend(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='a/'+dest if o.exists() else '/dev/null',tofile='b/'+dest));manifest.append({'path':dest,'baseSha256':hashlib.sha256(o.read_bytes()).hexdigest() if o.exists() else None,'newSha256':hashlib.sha256(f.read_bytes()).hexdigest()})
for name in ['package.json','package-lock.json']:
 old=subprocess.check_output(['git','show','738ab9b72056c83bbcf4d88f37edf003073eea74:frontend/'+name],cwd='D:/Scholera').decode();new=(cur/name).read_text();dest='frontend/'+name;patch.extend(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='a/'+dest,tofile='b/'+dest));manifest.append({'path':dest,'baseSha256':hashlib.sha256(old.encode()).hexdigest(),'newSha256':hashlib.sha256((cur/name).read_bytes()).hexdigest()})
(r/'motion-refinement.patch').write_text(''.join(patch),encoding='utf-8');(r/'change-manifest.json').write_text(json.dumps(manifest,indent=2));print(len(manifest),'changed files; patch bytes', (r/'motion-refinement.patch').stat().st_size)
