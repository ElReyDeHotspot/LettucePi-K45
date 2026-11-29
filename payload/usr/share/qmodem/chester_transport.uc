#!/usr/bin/ucode
'use strict';
import { cursor } from 'uci';
import { readfile, stat } from 'fs';

// The vendor scanner canonicalizes associated USB requests to the PCIe slot,
// even when that endpoint is absent. Keep its association for PCIe mode, and
// remember it while using USB so switching back remains automatic.
if (trim(readfile('/tmp/sysinfo/board_name') || '') != 'misectel,m02k45')
 exit(0);
let u = cursor();
if (u.get('qmodem', 'main', 'block_auto_probe') == '1')
 exit(0);
// Never commit another page's unsaved modem settings as part of discovery.
if (length(u.changes('qmodem') || {}))
 exit(0);
if (u.get('qmodem', 'pcie0', 'slot') != '0002:01:00.0' ||
    u.get('qmodem', 'usb0', 'slot') != '2-1')
 exit(0);

let associated = u.get('qmodem', 'pcie0', 'associated_usb');
let saved = u.get('qmodem', 'pcie0', 'chester_usb_fallback');
let pcie = stat('/sys/bus/pci/devices/0002:01:00.0');
let usb = stat('/sys/bus/usb/devices/2-1');
let changed = false;
if (!pcie && usb && associated == '2-1' && (!saved || saved == '2-1')) {
 u.set('qmodem', 'pcie0', 'chester_usb_fallback', associated);
 u.delete('qmodem', 'pcie0', 'associated_usb');
 changed = true;
}
else if (pcie && saved == '2-1' && !associated) {
 u.set('qmodem', 'pcie0', 'associated_usb', saved);
 u.delete('qmodem', 'pcie0', 'chester_usb_fallback');
 changed = true;
}
if (changed && !u.commit('qmodem'))
 exit(1);
