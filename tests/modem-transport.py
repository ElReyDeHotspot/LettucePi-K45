"""Generate native ucode fixtures; every filesystem/UCI operation is mocked."""
from pathlib import Path
import json
import sys

repo = Path(__file__).resolve().parents[1]
source = (repo/'payload/usr/share/qmodem/chester_transport.uc').read_text(encoding='utf-8')
body = '\n'.join(line for line in source.splitlines() if not line.startswith(('#!', 'import ')))
body = body.replace('exit(0);', 'return;').replace('exit(1);', "die('commit failed');")
code = '''
let cfg, writes, commits, pending, board, pciePresent, usbPresent;
function check(ok, message) { if (!ok) die(message + '\\n'); }
function readfile(path) { return board; }
function stat(path) { return index(path, '/pci/') >= 0 ? (pciePresent ? {} : null) : (usbPresent ? {} : null); }
function cursor() { return {
 get: function(pkg, section, key) { return cfg[section]?.[key]; },
 changes: function(pkg) { return pending; },
 set: function(pkg, section, key, value) { cfg[section][key] = value; writes++; },
 delete: function(pkg, section, key) { delete cfg[section][key]; writes++; },
 commit: function(pkg) { commits++; return true; }
}; }
function fixture() {
 cfg = { main: {}, usb0: {slot:'2-1'}, pcie0: {slot:'0002:01:00.0', associated_usb:'2-1'} };
 writes = 0; commits = 0; pending = {}; board = 'misectel,m02k45'; pciePresent = false; usbPresent = true;
}
function policy() {
''' + body + '''
}
function run() { policy(); }
fixture(); run(); check(cfg.pcie0.chester_usb_fallback=='2-1' && !cfg.pcie0.associated_usb && commits==1, 'USB fallback failed');
run(); check(commits==1, 'repeated discovery committed again');
pciePresent=true; run(); check(cfg.pcie0.associated_usb=='2-1' && !cfg.pcie0.chester_usb_fallback && commits==2, 'PCIe association was not restored');
run(); check(commits==2, 'repeated PCIe discovery wrote settings');
fixture(); usbPresent=false; run(); check(writes==0, 'absent hardware changed settings');
fixture(); pending={qmodem:[['set','main','example','unsaved']]}; run(); check(writes==0, 'pending user changes were committed');
fixture(); cfg.main.block_auto_probe='1'; run(); check(writes==0, 'manual probing policy ignored');
fixture(); board='misectel,m01k43'; run(); check(writes==0, 'other board modified');
fixture(); cfg.pcie0.associated_usb='custom'; run(); check(writes==0, 'custom association overwritten');
fixture(); cfg.usb0.slot='custom'; run(); check(writes==0, 'custom slot overwritten');
print('PASS K45P USB/PCIe fallback, restoration, idempotence, absent hardware, pending settings, manual probing and custom slots. All operations mocked.\\n');
'''
Path(sys.argv[1]).write_text(code, encoding='utf-8', newline='\n')
