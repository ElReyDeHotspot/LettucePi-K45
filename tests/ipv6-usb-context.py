"""Generate native ucode fixtures for USB-specific IPv6 context selection."""
from pathlib import Path
import sys

repo = Path(__file__).resolve().parents[1]
source = (repo/'payload/usr/libexec/chester-ipv6').read_text(encoding='utf-8')
context = source[source.index('function context()'):source.index('function status()')]
code = '''
import {activeMode,defaults} from '/usr/share/chester/ipv6.uc';
let board='misectel,m02k45',driver='cdc_ether',transport='usb',mode='auto',pd=false;
function globalIP(address) { return !!match(address||'',/^2/); }
function arr(value) { return type(value)=='array'?value:value==null?[]:[value]; }
function readfile(path) { return path=='/tmp/sysinfo/board_name'?board:'0x100'; }
function readlink(path) { return '../../../bus/usb/drivers/'+driver; }
function jsonfile(path) { return {has_pd:pd,ra:'2001:db8::2/64,3600,3600,0,0'}; }
const RUNTIME='/tmp/chester-ipv6';
function call(object,method) { return {interface:[
 {interface:'wwan0v6',up:true,l3_device:'usb0','ipv6-address':[{address:'2001:db8::2',mask:64}], 'ipv6-prefix':pd?[{address:'2001:db8::',mask:56}]:[]},
 {interface:'lan',l3_device:'br-lan','ipv6-address':[{address:'2001:db8::1',mask:64},{address:'fd00:1234::1',mask:64}]}
]}; }
function cursor() { return {
 foreach:function(config,type,callback) {
  if(config=='network')callback({'.name':'wwan0v6',proto:'dhcpv6',device:'@wwan0',modem_config:'2_1'});
  if(config=='firewall') { callback({name:'wan',network:['wwan0v6']}); callback({name:'lan',network:['lan']}); }
 },
 get:function(config,section,key) {
  if(config=='network'&&section=='globals'&&key=='ula_prefix')return 'fd00:1234::/48';
  if(config=='network'&&key=='modem_config')return '2_1';
  if(config=='qmodem'&&key=='name')return 'rm551e-gl';
  if(config=='qmodem'&&key=='data_interface')return transport;
  if(config=='chester_ipv6'&&!key)return {};
  if(config=='chester_ipv6'&&key=='mode')return mode;
  if(config=='dhcp'&&key=='ra')return 'server';
  return null;
 }
}; }
''' + context + '''
function check(ok,message) { if(!ok)die(message+'\\n'); }
let c=context(); check(c.usb_ecm&&activeMode(c.settings,c)=='nat66','verified USB ECM not selected');
check(c.lan_address=='fd00:1234::1','NAT66 health check chose a stale carrier address');
check(c.settings.mode=='auto','saved automatic preference changed');
driver='qmi_wwan'; c=context(); check(!c.usb_ecm&&activeMode(c.settings,c)=='relay','non-ECM policy changed');
driver='cdc_ether'; transport='pcie'; c=context(); check(!c.usb_ecm,'PCIe treated as USB ECM');
transport='usb'; board='misectel,m01k43'; c=context(); check(!c.usb_ecm,'other board treated as K45P');
board='misectel,m02k45'; pd=true; c=context(); check(activeMode(c.settings,c)=='pd'&&c.lan_address=='2001:db8::1','delegated prefix no longer preferred');
pd=false; mode='relay'; c=context(); check(activeMode(c.settings,c)=='relay'&&c.lan_address=='2001:db8::1','explicit relay preference changed');
print('PASS USB IPv6 context: exact board/modem/driver, automatic NAT66, correct LAN source, PCIe and delegated-prefix preference, explicit modes. All runtime reads mocked.\\n');
'''
Path(sys.argv[1]).write_text(code, encoding='utf-8', newline='\n')
