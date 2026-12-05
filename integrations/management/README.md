# Next K45P revision management support — staged, not released

This is K45P full-firmware staging work, successfully tested through a temporary
development overlay on a physical K45P running Rev. 22. The overlay was removed
after testing and original settings restored. The already-published Rev. 22 was
installed with settings retained before testing; management support is not baked
into that release. No new REV image was packed, signed or published. The existing
palette/header edits are untouched.

## Supported operations

| Service | Monitoring | Configuration |
| --- | --- | --- |
| SNMPv3 authPriv, UDP 161 | Standard system, interface/ifX, IP, host-resource and UCD information supported by Net-SNMP | Operator role can SET only sysContact.0, sysName.0 and sysLocation.0; persistent across service restart. These are the agent's identity fields, not the Linux hostname. |
| NETCONF over SSH, TCP 830 | Chester model: model, kernel, uptime, available memory, interface state and RX/TX bytes; NETCONF session/schema monitoring | Operator role edits hostname, POSIX timezone, zone name, contact and location in `chester-router`; validated running edits and candidate/commit apply to UCI. Confirmed-commit timeout restores prior values. |
| iperf3 | On-demand TCP/UDP throughput testing | CLI client or explicitly started server; no boot service |

NETCONF uses the namespace `urn:chester:params:xml:ns:yang:chester-router`.
Its contact/location describe UCI system identity; SNMP's identity fields are
separate Net-SNMP state. Neither protocol exposes arbitrary UCI, shell execution,
modem commands, firewall editing or WAN/LAN reconfiguration. NETCONF has no
separately editable startup datastore: successful changes persist in UCI.
URL imports, call-home and TLS listeners are disabled in the Chester server.

Both management services are disabled in a clean image. No listeners, public
communities, controller accounts/keys, host keys or SNMPv3 credentials are baked
in. Provisioning requires explicit local root commands. A monitor role can read;
an operator role adds the writes listed above. The NETCONF username is
`chester-netconf`, authenticated only by the provisioned SSH public key. NACM
denies reads of management secrets and configuration of other modules.

## Provisioning after a future authorized installation

Set the exact current LAN IPv4 address; wildcard and WAN binding are refused.
For example, with the tested LAN address of `192.168.10.1`:

```sh
uci set chester_management.main.bind_address='192.168.10.1'
uci commit chester_management

# Prompts privately for separate SHA-256 authentication and AES passphrases.
chester-management snmp-user mycontroller operator
chester-management enable snmp

# Copy only your controller's public SSH key to this path first.
chester-management netconf-key /tmp/controller.pub operator
chester-management enable netconf
chester-management status

# Stop either service explicitly.
chester-management disable snmp
chester-management disable netconf
```

Use `monitor` instead of `operator` for read-only access. SNMP accepts 12–64
characters in its prompted passphrases; the prompt rejects characters that
could alter the configuration-file syntax. Rotate an SNMP identity by first
disabling SNMP and explicitly removing its old private state, then provisioning
again. NETCONF key/role changes require NETCONF to be disabled first. Re-run
NETCONF provisioning after a LAN address change. No firewall rules are added.
The normal LAN firewall must already permit input to the router.

iperf3 is a user-space executable, not a kernel module. Examples:

```sh
iperf3 -c <test-server-address> -t 10
# Optional foreground server, bound to LAN; Ctrl-C stops it.
iperf3 -s -B 192.168.10.1
```

Minimal NETCONF running edit after retrieving the initial configuration:

```xml
<rpc xmlns="urn:ietf:params:xml:ns:netconf:base:1.0" message-id="1">
  <edit-config>
    <target><running/></target>
    <config>
      <router xmlns="urn:chester:params:xml:ns:yang:chester-router">
        <system><hostname>Chester-site-a</hostname></system>
      </router>
    </config>
  </edit-config>
</rpc>
```

The backend rejects pending, uncommitted changes in the UCI system package
instead of committing another session's edits. Failed writes and aborted
transactions restore the original system configuration, hostname and timezone.
A journal permits recovery if the backend stops mid-transaction. Keep My Settings
preserves private management state via `lib/upgrade/keep.d`; a factory reset or
clean flash removes it. Simultaneous edits from other UCI tools and physical
power-loss recovery still require hardware testing.
LuCI system apply events reload the adapter. After changing system settings
with a separate CLI tool, restart `chester_management` before using NETCONF so
its running datastore reflects those external changes.

## Build inputs and staging

Pinned aarch64 APKs and their original signed package indexes are under
`packages/`; `manifest.json` records exact versions and SHA-256 hashes. Offline
staging verifies the indexes with the image's existing ImmortalWrt trusted key
and lets APK verify package content against those indexes. No untrusted-install
flag or replacement trust key is used. Package scripts are never run while
staging. All existing package versions, including vendor libc/kernel/modules,
are preserved. Original Net-SNMP communities and upstream automatic NETCONF
setup are removed, and direct upstream init scripts are disabled.

The upstream Netopeer2 2.4.5 package has obsolete setup scripts and omits the
matching libnetconf2 schemas. `payload/usr/share/chester-management/modules`
supplies schemas from Netopeer2 2.4.5 and libnetconf2 3.7.10. The vendored
Netopeer2 server source retains its upstream BSD license. Chester builds it
with URL support disabled and omits the two upstream checks that otherwise
require startup/call-home features. Musl-compatible upstream clock-lock fallback
functions are selected. No vendor kernel or module is rebuilt.

`scripts/build-management.py` builds only the two user-space NETCONF binaries.
It requires the matching sysrepo 3.7.11, libyang 3.13.6 and libnetconf2 3.7.10
public headers, compatible libssh headers, and pcre2.h. For the present SDK:

```sh
python3 scripts/build-management.py --sdk <sdk> --headers <include-directory> --root <offline-root-with-management-apks>
```

Fully stripped APK libraries have no ELF section table. The build script reads
their exported dynamic functions and creates temporary link-only import
libraries with the original SONAMEs. Those temporary files are never shipped;
runtime always uses the authenticated APK libraries. A hash manifest prevents
staging stale backend/server binaries after source changes.

`scripts/prepare-rootfs.py` calls offline package staging before copying Chester
overrides. Set `CHESTER_APK` to the host SDK's APK executable. Do not bypass this
step by copying `payload/` alone. No management init link is enabled by staging.
This step prepares a directory only; it does not pack firmware.

## Verification and remaining checks

Prior local validation of the shared implementation on December 1, 2026 (physical K45P results will be recorded separately):

- Offline installation of all 17 pinned packages from signed local indexes,
  without changing any existing BIN66 package version.
- Real SSH NETCONF sessions on native builds of the matching upstream stack:
  operational reads, running/candidate writes, validation, failed-apply rollback,
  confirmed-commit timeout rollback, restart persistence, NACM denial of unrelated
  writes, and monitor-role write rejection.
- Actual ARM SNMP binaries under QEMU: v3 SHA-256/AES reads, identity SETs,
  restart persistence, blocked interface writes, monitor-role SET rejection and
  v2c `public` rejection.
- Actual ARM UCI and shell adapter: persistent writes, unrelated option
  preservation, abort/recovery, failed-commit rollback, refusal of pending UCI
  edits and literal treatment of shell metacharacters.
- Actual ARM iperf3 3.22 client/server TCP transfer under QEMU. The ARM NETCONF
  server loads successfully against the pinned libraries.

The earlier QEMU environment returned ENOSYS during sysrepo robust-mutex
initialization. Physical K45P testing below verified the target stack directly.

## Physical K45P verification — December 1, 2026

- Verified `misectel,m02k45`, kernel 6.12.94, ROM Rev. 22 / 1.0.22, build
  `202611292100`. The signed full-firmware and app channels report no newer
  update. The existing published Rev. 22 passed its signed manifest/hash and
  stock sysupgrade checks and was installed with customer settings retained.
- Verified all 17 pinned packages offline without replacing vendor package
  versions. Added the missing OpenSSL CLI dependency required for per-device
  NETCONF host-key provisioning. Temporary runtime file hashes were checked
  on the router; no vendor library, kernel or module was replaced.
- SNMPv3 SHA-256/AES monitoring returned system uptime, available memory, LAN
  and active cellular interfaces. Operator SETs changed sysName, sysContact and
  sysLocation and persisted across a service restart. Out-of-scope writes,
  monitor-role writes and v2c `public` access were rejected. Initial cleartext
  provisioning directives were converted to Net-SNMP's persistent user state.
- Real NETCONF-over-SSH returned the physical model/kernel, memory and dynamic
  interface data. Operator edits changed actual UCI hostname, timezone, zone
  name, contact and location. Invalid hostname and NACM-authentication changes
  were rejected. Candidate edits stayed unapplied until validate/commit;
  confirmed-commit timeout restored the previous actual hostname. Settings
  persisted through a service restart. A monitor could read but could not edit.
- iperf3 completed LAN TCP upload and reverse tests at approximately 50 Mbps
  each (deliberately paced short functional tests), plus a 10 Mbps UDP test.
  These are functional results, not maximum-throughput benchmarks.
- Router IPv4 and IPv6 HTTPS returned 204 after testing. Exact pre-test system
  and network config bytes, kernel hostname, pending UCI drafts and APK database
  were restored/verified. Temporary runtime files, private management state,
  shared-memory paths and listeners were removed; services remain uninstalled
  on the restored Rev. 22 baseline. Backups and raw captures remain private.

Management uses IP-layer services and enumerated kernel interfaces, with no
PCI/USB branch or fixed modem interface name. The first run used actual USB
`qmi_wwan_q`. The following PCI run used the same firmware and management binaries:

- The RM551E initially reported `data_interface=1,1` and `pcie/mode=1` (Root
  Complex) while its actual data path remained USB. The captured stock command
  list specifies `data_interface=1,0` for PCIe data.
- Set/read back `data_interface=1,0` and `pcie/mode=0` (Endpoint). After the user's
  cold power cycle, the kernel enumerated `0002:01:00.0`, ID `17cb:0309`, with
  the existing vendor `mhi_q` driver and MHI control nodes. Normal PCI discovery
  added the modem profile. Actual cellular data used `rmnet_mhi0.1`, with IPv4
  and IPv6 default routes and successful interface-bound HTTPS 204 checks.
- Repeated the entire live SNMP/NETCONF suite, including real UCI configuration,
  restart persistence, validation, candidate/commit, confirmed-commit rollback
  and monitor-role rejection. All passed. Dynamic monitoring included
  `rmnet_mhi0`, with no implementation change or transport-specific backend.
- iperf3 TCP upload/reverse and UDP transfers passed again. Restored the
  management-test settings and removed temporary binaries, keys, state and
  listeners. Left the modem on working PCIe. No vendor kernel/module, firmware
  image, theme or pre-existing palette/header edit was changed by the PCI tests.

These AT settings were a per-unit change to enable the requested PCI test.
Firmware staging does not force modem mode; USB remains supported. Successful
physical coverage now includes both USB and PCIe on the connected RM551E/K45P.

Full-image boot/reboot with these additions, physical power-loss recovery,
additional controller interoperability and final packed-image size remain
unverified. No new REV has been built or flashed for these changes.

## Network → Advanced

The shared Advanced page has SNMP, NETCONF and iperf3 tabs. Root-only jobs
provision write-only SNMP passwords through stdin, preserve saved credentials
when blank, accept raw controller public keys, and support monitor/operator
access. Dedicated ACLs expose only validated actions, not arbitrary shell or
file access. Job failures restore previous management settings. SNMP/NETCONF
remain off until explicitly enabled and bind to the current LAN IPv4 address.
iperf3 clients run 2–30 seconds, with upload/reverse/UDP and optional bandwidth;
the one-test LAN server stops after 120 seconds or explicit cancellation.

New Advanced entry points passed live K45P tests for SNMP SET persistence,
credential-preserving role changes, NETCONF reads/configuration/candidate
validation/discard and iperf upload/reverse/UDP/client results. Test credentials
and settings were removed/restored; installed tools remain as a development
overlay during that earlier test. Rev. 26 includes the optional Advanced tools
in the full firmware, with services disabled until explicitly enabled.
See `../releases/rev26-validation.json` for the current release validation.
