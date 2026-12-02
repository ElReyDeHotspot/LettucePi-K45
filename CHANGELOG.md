# Changelog

## Rev. 23 · v1.0.23 — December 2, 2026

Full firmware `1.0.23`, ROM build `202612020509`, 42.684 MiB.

WiFi as WAN, three-link weighted balancing and Network Advanced are baked into
this image. Extracted-image, packaged UI, credential/default-state and vendor
calibration checks passed. Stock `sysupgrade -T` accepted the exact image on
the identified K45P without changing settings or boot state. Rev. 23 has not
been flashed or boot-tested; full physical three-link testing remains pending.
The overlay measurements below remain separate from firmware boot evidence.

- Normalize all inherited and Chester RPC modules/ACLs to 0644 during packing
  so rpcd does not discard a writable vendor backend.

- December 2: live K45P 150-second unconfirmed WiFi disconnect rolled back and
  restored the saved A&N connection and DHCP. Asynchronous scans found A&N
  without blocking status. Final checks preserved Rev. 22, the same boot,
  actual PCI/MHI and every original vendor package version. Management test
  credentials/listeners were removed; A&N and the development pages remain.

- December 1: implemented Network → WiFi as WAN with radio selection, nearby
  network scans, WPA2/WPA3 Personal, hidden SSIDs, masked write-only passwords,
  connection/signal/address status and a Failover link. Native STA/DHCP WANs
  participate in all three failover priorities and weighted load balancing.
  Pinned Travelmate handles station retries and shared-radio AP fallback;
  captive-portal automation is off. Existing AP/MLO/client configurations are
  protected. Unconfirmed setup rolls back from a private recovery journal;
  early boot recovery restores configuration before network startup.
- Added the approved Network → Advanced page with SNMP, NETCONF and iperf3
  tabs. Dedicated RPCs validate inputs; SNMP secrets stay out of status, logs
  and process arguments. Provisioning preserves credentials when left blank,
  supports access-role changes and restores prior settings on failure. iperf3
  has bounded upload/reverse/UDP clients and a LAN-only, one-test server with
  a 120-second deadline and explicit Stop. Management defaults remain off.
- K45P Rev. 22 development-overlay evidence: A&N associated on 5 GHz and
  obtained DHCP. With Ethernet disconnected, real LAN HTTP tests passed:
  1:3 Cellular/WiFi weights selected 63/177 connections (240/240 successful);
  3:1 selected 185/56; 1:1 selected 129/116, including background traffic.
  Cellular and WiFi interface-disconnect tests each passed LAN HTTP traffic
  and recovery into the healthy pool. Original Failover preferences restored.
  Ethernet disconnection/recovery and full physical three-link testing remain
  pending at the user's request. No K43P physical deployment is claimed.
- Advanced's new entry points passed live SNMPv3 operator reads/SET/restart
  persistence and credential-preserving role changes; NETCONF SSH reads,
  actual persistent UCI configuration and candidate/validate/discard; iperf3
  LAN upload/reverse/UDP and asynchronous client JSON results. Test credentials
  and system/management settings were restored; tools remain installed on the
  K45P as a development overlay. No BIN/REV was built, flashed or published.

- December 1: staged three-link weighted IPv4 LAN connection balancing in
  Failover. All healthy Primary, Secondary and Tertiary uplinks participate;
  each weight is configurable from 1–100 (default 1:1:1). Failed links leave
  the pool and recovered links rejoin after the configured healthy checks.
  Weights stay attached to their connection when priorities are rearranged.
  Automatic mode keeps the fresh-install Cellular → Ethernet → WiFi order;
  saved custom orders and weights remain intact. This distributes connections,
  not packets or the bandwidth of a single download. Existing sessions may
  reconnect after an uplink failure; IPv6 retains its existing routing.
- Staged dynamic PCI/USB cellular resolution, tertiary status and M-Lab link
  testing, and dedicated guarded policy tables with per-connection marks that
  preserve unrelated mark bits. All-down tables block traffic; cleanup covers
  the third table and owned health-probe rules. No vendor kernel, modules,
  calibration, theme or customer configuration changes were made by testing.
- Offline verification: actual Linux nftables/routing in an isolated network
  namespace passed all eight link-health combinations, weighted traffic
  distribution, failed-link exclusion, recovery, connection stickiness,
  idempotence, invalid-setting rejection, foreign-table protection and cleanup.
  Target ARM ucode fixtures passed PCI/USB discovery, saved/default order,
  three-link selection and weight persistence/validation. UI fixtures passed
  three controls, calculated shares, weight-preserving moves/selector swaps,
  tertiary test readiness and save arguments. No physical three-uplink test
  or WiFi association test has been performed; these are staged source fixes,
  not an installed overlay or a published firmware change. No BIN/REV built.

- December 1: added SNMPv3 SHA-256/AES, NETCONF-over-SSH and on-demand iperf3
  staging for K45P. Management services default off, bind to the configured LAN
  IPv4 address and require explicit per-device provisioning. Monitor and operator
  roles separate status access from writes. SNMP SET is limited to persistent
  agent name/contact/location. NETCONF configures validated UCI hostname,
  timezone, zone name, contact and location through running or candidate/commit;
  it also reports model, kernel, uptime, memory and dynamic interface counters.
  SNMP identity fields are separate from NETCONF/UCI system identity. Arbitrary
  modem, network and firewall configuration is not exposed.
- Added 17 pinned packages and signed original indexes, including the OpenSSL
  CLI needed for NETCONF host-key provisioning. Replaced obsolete upstream
  NETCONF setup with matching schemas and a Chester server without URL imports,
  call-home or a separate editable startup datastore. Staging preserves vendor
  package versions and disables upstream automatic management services. iperf3
  is user-space software and starts no server at boot. No kernel/module changes.
- Before live testing, updated the identified K45P from Rev. 20 to the existing
  signed Rev. 22 / 1.0.22, build `202611292100`, with settings retained. Manifest,
  image hash and stock sysupgrade validation passed. Post-update firmware/app
  channels reported no newer release; router IPv4/IPv6 HTTPS both returned 204.
  Backups and the original pending network draft were saved privately. The user
  changed modem mode/rebooted separately before testing.
- Physical Rev. 22 development-overlay tests passed SNMP monitoring and permitted
  SET persistence; NETCONF operational reads, actual UCI edits, candidate/commit,
  validation, restart persistence and confirmed-commit rollback; rejected
  unauthorized/monitor writes; and iperf3 TCP upload/reverse plus UDP transfers.
  TCP tests were paced at 50 Mbps and UDP at 10 Mbps for functional verification.
  IPv4/IPv6 HTTPS remained working after tests. Exact system/network configuration,
  hostname, pending drafts and APK database were restored; temporary software,
  state, shared memory and listeners were removed. This is an overlay test, not
  management support baked into the published Rev. 22 image.
- Interface monitoring is dynamic and transport-independent. The first run used
  actual USB `qmi_wwan_q`, followed by a successful physical PCIe run on the same
  Rev. 22 firmware and management binaries. The modem initially reported
  `data_interface=1,1` and Root Complex `pcie/mode=1` while traffic used USB.
  For the requested PCI test, set and read back `data_interface=1,0` and Endpoint
  `pcie/mode=0`, then the user cold-power-cycled the unit. The kernel enumerated
  `0002:01:00.0`, ID `17cb:0309`, bound to the existing `mhi_q` driver. Standard
  modem discovery added the PCI profile and dialed `rmnet_mhi0.1`; IPv4/IPv6
  default routes and interface-bound HTTPS 204 responses verified the PCI bearer.
- Repeated the full SNMP/NETCONF monitoring, configuration, persistence, role
  rejection and rollback suite plus iperf3 upload/reverse/UDP tests over the
  verified PCI runtime; all passed. Temporary management software/state/listeners
  were removed and management-test configuration restored. The router was left
  connected over working PCIe. The modem-mode correction is per-unit runtime
  configuration, not a forced first-boot mode or a new firmware fix. Both USB and
  PCI remain supported. New-image boot, physical power-loss recovery, additional
  controllers and final image size remain unverified. Existing theme/menu
  organization and both pre-existing palette/header edits were preserved.
  No new REV image was built or published.


## Rev. 22 · v1.0.22 — November 29, 2026

- Added automatic USB discovery when the paired PCIe endpoint is absent;
  retained the saved association for automatic restoration when PCIe returns.
  Kept vendor modem profiles, port rules, custom slots and unsaved settings.
- Scoped the RM551E ECM duplicate-address workaround to its verified K45P USB
  link. Automatic IPv6 uses NAT66 on that transport; delegated prefixes,
  explicit modes and PCIe selection retain their existing policy. NAT66 health
  checks use the local-prefix LAN source when old carrier addresses linger.
- System Update and Overview check signed full firmware alongside app updates,
  compare full releases against ROM, and retain explicit full/app install routing.
  Resource cache invalidation is included. Published cumulative signed discovery
  repairs for app-enabled Rev. 19 (App 3), Rev. 20 (App 2) and Rev. 21 (App 1).
- Added Skip Setup on every Quick Start step without applying the draft.
  Retained optional separate Wi-Fi 7 MLO and the existing theme/menu structure.
- USB overlay tests passed Cellular Info/SIM controls, router and LAN-client
  IPv4/IPv6 reachability. Native policy/hardware fixtures passed. The exact full
  image passed stock `sysupgrade -T` and signing-trust verification; kernel/DTB,
  calibration preservation, packaged JavaScript and startup hooks were checked.
- Prepared the signed revision-zero app baseline for ROM build `202611292100`.
  The full Rev. 22 image was not flashed or boot-tested, and a live switch back
  to PCIe remains untested. Pre-existing palette/header edits were excluded.

## Rev. 21 · v1.0.21 — November 27, 2026

- Baked the separate Wi-Fi 7 MLO controls, board/stack capability probe and
  checked save/apply into full firmware. MLO defaults off; main and guest Wi-Fi
  settings are preserved. The MLO network uses LAN access and WPA3 SAE extended
  key/GCMP-256 across the 2.4 GHz and 5 GHz links.
- Included the current Overview app-update detection fixes and coherent signed
  app bootstrap. Added a signed revision-zero baseline for ROM build
  `202611270021`.
- Preserved the vendor Linux 6.12.94 kernel, device tree, matching radio
  modules/firmware, calibration artifacts and existing signing trust. The two
  pre-existing palette/header edits were excluded from the image and commit.
- Final-image extraction, MLO payload, JavaScript packaging, Wi-Fi save/enable,
  native capability and calibration-preservation checks passed. Stock
  `sysupgrade -T` accepted the exact image on the identified K45P; this test
  does not flash or reboot the router. Network/wireless settings stayed intact.
- The earlier Rev. 20 development-overlay test demonstrated two MLD links and
  IPv4/IPv6 connectivity on one RZ717 client, as detailed below. Rev. 21 has
  not been flashed or boot-tested. Aggregate/simultaneous throughput,
  long-duration operation and additional-client interoperability remain
  unverified.

## November 26, 2026 — MLO development update

- Added an optional separate Wi-Fi 7 MLO network to the existing Wi-Fi page.
  It defaults off and preserves the main and guest networks' names/passwords.
  The new AP uses LAN access, WPA3 SAE extended key, GCMP-256, required protected
  management frames and neighbor reporting across the 2.4 GHz and 5 GHz links.
- Added a read-only, board-specific installed-stack capability probe and checked
  save/apply with rollback. Invalid credentials, configuration-name conflicts,
  foreign MLO configurations, pending UCI changes and incompatible radio settings
  are rejected before writing. Regular Wi-Fi saves protect active MLO radio
  dependencies. Disabling MLO retains its saved credentials.
- Verified a two-link MLD association on a Windows RZ717 Wi-Fi 7 client and
  interface-bound IPv4/IPv6 HTTPS. A disconnected full scan and reconnect were
  needed to refresh discovery before both links negotiated.
- Tested frontend validation and settings preservation, native capability
  fixtures, desktop Night and mobile Sun layouts. Temporary test networking was
  removed and the router's original wireless configuration restored byte-for-byte.
- No claim of aggregate or simultaneous dual-link throughput: the displayed
  1441.2 Mbps value was a PHY rate, and the client did not establish simultaneous
  transmission performance. Long-duration and additional-client testing remain
  unverified. The live successful association used direct UCI configuration;
  the positive UI save path has fixture coverage.

These are source and local development-overlay changes. They are not baked
into published Rev. 20 and no new K45P full firmware or signed app update is
published by this change.
