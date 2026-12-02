from pathlib import Path
import tempfile,subprocess
script=Path(__file__).resolve().parents[1]/'payload/lib/upgrade/chester-fit-space.sh'
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp);u=root/'ubi0';f=root/'ubi0_2';u.mkdir();f.mkdir();(f/'name').write_text('fit');(u/'eraseblock_size').write_text('126976');(f/'reserved_ebs').write_text('338');(u/'avail_eraseblocks').write_text('0');image=root/'image'
 def check(size,passed):
  with image.open('wb') as out:out.truncate(size)
  r=subprocess.run(['sh','-c','. "$1"; chester_fit_space_check "$2" "$3"','sh',str(script),str(image),str(root)],capture_output=True,text=True)
  assert (r.returncode==0)==passed,(size,r.stderr)
 check(42901758,True);check(42917888,True);check(42917889,False);check(44757246,False)
 (u/'avail_eraseblocks').write_text('15');check(44757246,True)
 (u/'avail_eraseblocks').write_text('broken');check(44757246,False)
 (u/'avail_eraseblocks').write_text('0');(f/'name').write_text('rootfs_data');check(1,False)
print('PASS: live allocation boundaries, rejected Rev23 size, free blocks, invalid/missing layout')
