"""Run the actual shell helper against fake sysfs, sysctls, UCI and ip."""
from pathlib import Path
import os
import re
import subprocess
import tempfile

repo = Path(__file__).resolve().parents[1]
source = (repo/'payload/usr/libexec/chester-ipv6-linklocal').read_text()
with tempfile.TemporaryDirectory(prefix='k45-usb-dad-') as folder:
    root = Path(folder)
    for name in ['bin', 'sys/bus/usb/devices', 'sys/class/net/usb0',
                 'sys/devices/usb2/2-1/2-1:1.10', 'sys/bus/usb/drivers/cdc_ether',
                 'proc/sys/net/ipv6/conf/usb0', 'proc/sys/net/ipv6/conf/br-lan', 'tmp/sysinfo']:
        (root/name).mkdir(parents=True, exist_ok=True)
    modem = root/'sys/devices/usb2/2-1'
    (root/'sys/bus/usb/devices/2-1').symlink_to(modem)
    (root/'sys/class/net/usb0/device').symlink_to(modem/'2-1:1.10')
    (modem/'2-1:1.10/driver').symlink_to(root/'sys/bus/usb/drivers/cdc_ether')
    (modem/'idVendor').write_text('2c7c\n')
    (modem/'idProduct').write_text('0122\n')
    board = root/'tmp/sysinfo/board_name'
    board.write_text('misectel,m02k45\n')
    uci = root/'bin/uci'
    uci.write_text('''#!/bin/sh
case "$3" in
 network.testv6.modem_config) echo modem;;
 qmodem.modem.name) echo "$TEST_MODEM_NAME";;
 qmodem.modem.data_interface) echo "$TEST_TRANSPORT";;
esac
''')
    ip = root/'bin/ip'
    ip.write_text('#!/bin/sh\necho "usb0: BROADCAST,MULTICAST,UP"\n')
    uci.chmod(0o755)
    ip.chmod(0o755)
    script = root/'helper.sh'
    script.write_text(re.sub(r'/(sys|proc|tmp/sysinfo)/', lambda match: str(root/match[1])+'/', source))
    env = {**os.environ, 'PATH': str(root/'bin')+':'+os.environ['PATH'],
           'TEST_MODEM_NAME': 'rm551e-gl', 'TEST_TRANSPORT': 'usb'}
    def run(expected):
        for dev in ['usb0', 'br-lan']:
            for key in ['accept_dad', 'dad_transmits']:
                (root/f'proc/sys/net/ipv6/conf/{dev}/{key}').write_text('1\n')
        subprocess.run(['sh', str(script), 'testv6', 'usb0'], env=env, check=True)
        for key in ['accept_dad', 'dad_transmits']:
            assert (root/f'proc/sys/net/ipv6/conf/usb0/{key}').read_text().strip() == expected
            assert (root/f'proc/sys/net/ipv6/conf/br-lan/{key}').read_text().strip() == '1'
    run('0')
    env['TEST_TRANSPORT'] = 'pcie'; run('1')
    env['TEST_TRANSPORT'] = 'usb'; env['TEST_MODEM_NAME'] = 'other'; run('1')
    env['TEST_MODEM_NAME'] = 'rm551e-gl'; board.write_text('misectel,m01k43\n'); run('1')
    board.write_text('misectel,m02k45\n'); (modem/'idProduct').write_text('other\n'); run('1')
print('PASS RM551E ECM DAD workaround: verified USB link only; LAN, other modems, other boards, PCIe and other USB IDs unchanged. All hardware mocked.')
