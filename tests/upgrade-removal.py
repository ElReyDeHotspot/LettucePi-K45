from pathlib import Path
import sys,subprocess
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from upgrade_safety import NEW
for failure,expected in [('rootfs_data',['rootfs_data']),('rootfs',['rootfs_data','rootfs']),('fit',['rootfs_data','rootfs','fit']),('', ['rootfs_data','rootfs','fit'])]:
 script='''board_name() { echo misectel,m02k45; }
ubirmvol() { echo "$3"; [ "$3" != "'''+failure+'''" ]; }
test_remove() {
data_ubivol=ubi0_3;root_ubidev=ubi0;kern_ubidev=ubi0;root_ubivol=ubi0_4;kern_ubivol=ubi0_2;CI_KERNPART=fit;CI_ROOTPART=rootfs
'''+NEW+'''
}
test_remove
'''
 r=subprocess.run(['sh','-c',script],capture_output=True,text=True)
 assert r.stdout.splitlines()==expected,(failure,r.stdout)
 assert (r.returncode!=0)==bool(failure)
print('PASS: failed settings removal preserves existing FIT; all removal failures stop further operations')
