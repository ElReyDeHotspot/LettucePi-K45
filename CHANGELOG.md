# Changelog

## Rev. 28 · v1.0.28 — December 22, 2026

- QModem handles SIM selection and automatic failover. The active SIM has a Test SIM button.
- The dialer reads the physical slot before choosing the saved APN. SIM 2 inherits the first profile only when its APN is blank.
- Changing a separate standby profile leaves the active connection up. Switching SIMs avoids a second redial and checks readiness immediately.
- Quick Start applies the selected slot’s APN. Check both APNs after upgrading if an older release saved a profile to the wrong slot.
- Retains the Rev. 27 Linux 6.12.94 kernel, device tree and firmware signing key for `misectel,m02k45`.

## Rev. 27 · v1.0.27 — December 6, 2026

- Fix selection of scanned networks in Wireless as WAN. Selecting an access point fills in the connection settings and waits for Save & Connect.
- Match the LettucePi Sun and Night themes with a network list and connection form.
- Retain the Rev. 26 Linux 6.12.94 kernel, device tree, modules and board compatibility.

## Rev. 26 · v1.0.26 — December 4, 2026

- Add a Live Traffic dashboard with measured rates, grouped application/website
  and device traffic, filters, CSV and connection details. Recognize observed
  domains for common streaming, social, Apple, Google Play and gaming services.
  Label shared providers/CDNs as infrastructure; encrypted/direct-IP traffic
  without an identifiable name can remain unknown. No packet-content inspection.
- Match Failover controls to Guest Network: pill switches, equal WAN cards,
  aligned buttons, consistent spacing and desktop/mobile Sun/Night support.
  New-install priority is Cellular → Ethernet → WiFi WAN; retain saved orders.
- Include WiFi as WAN and Scheduled Reboot, disabled on clean installs.
  Preserve customer settings, vendor kernel/DTB/modules and calibration.
- Keep Advanced tools optional and preserve the existing FIT-space safeguards.
- Final image, UI/native fixtures, signed app baseline and local retained-settings
  flash/readback/boot checks are recorded in the release validation report.
  Physical three-WAN and throughput tests remain separate; no kernel migration.


## Rev. 25 · v1.0.25 — December 2, 2026

- Symmetrical failover mode buttons: five equal desktop controls; on mobile,
  two equal automatic/balance controls above three equal priority controls.
  Chester blue selection, Sun/Night appearance and equal heights are preserved.
- Added independent enable/disable switches for Cellular, Ethernet and WiFi WAN.
  Disabled links retain priority, weight and network settings while being omitted
  from health probes, failover selection and weighted balancing. Exclusions follow
  interfaces when reordered; older clients preserve them. Active policies require
  one enabled link, and forced modes reject a disabled selected link.
- ROM build `202612021745`, 41,931,006 bytes / 331 LEBs. Only the four reviewed
  failover implementation files and firmware identity differ from REV24. Vendor
  Linux 6.12.94, DTB, matching modules and calibration support are unchanged.
  Network Advanced remains an optional signed download. Existing REV24 is retained.
- Packaged UI/native RPC, monitor exclusion and upgrade-safety tests passed.
  The exact image was physically flashed and read back, then passed two normal
  UART-observed reboots: SSH returned in 81.8/71.2 seconds, with one
  bootloader start and 100 seconds of continued uptime after each. Original
  password/SSH identity, WiFi/failover settings and protected flash regions were
  verified; WiFi radios, LuCI and PCI/MHI modem detection passed.
- The original vendor watchdog remains unchanged (30-second timeout, 5-second
  feed). An earlier extra startup reset was also observed on vendor firmware;
  no REV25-specific watchdog defect or watchdog fix is claimed. UART-assisted
  vendor comparison/recovery and settings restoration are recorded separately.
- Full physical three-WAN recovery, cellular RF/throughput with antennas fitted,
  fresh USB-mode regression and K43P hardware tests remain separate. No K43 BIN
  was built or published.

### Successful stock K45P → REV25 upgrade — December 2, 2026

- Verified the stock-vendor to REV25 upgrade on a fresh K45P. The installed
  build `202612021745` and complete firmware readback match the published
  41,931,006-byte image and SHA-256. The factory/calibration partition hash
  matches this same unit's pre-upgrade stock capture.
- Post-upgrade checks passed: LuCI HTTP 200, enabled Wi-Fi radios up, PCI/MHI
  modem detected, and no serious kernel, storage or memory errors found. The
  normal vendor watchdog remains unchanged at 30-second timeout / 5-second feed.
- Final allocation: FIT 331 LEBs, settings 364 LEBs, recovery volume 159 LEBs.
  The stock preview's “Unable to Determine” version relation was informational:
  its vendor-version parser does not identify the Chester release label.
- These fresh-unit checks are separate from the earlier unit's reboot tests.
  Customer-setting preservation, additional controlled reboots and cellular
  RF/throughput were not newly tested on this fresh unit.

## Rev. 24 · v1.0.24 — December 2, 2026

- Replaces withdrawn Rev23. The failed unit retained its U-Boot and settings
  volume but had no FIT volume. The oversized Rev23 needed 353 LEBs while only
  338 were available with settings retained. Original removal stderr was not
  captured, so the precise reason settings space remained allocated is unproven.
- Added read-only FIT capacity checks before erase and again in the RAM upgrade
  path. Checked settings-volume removal happens before removal of working FIT;
  removal errors abort instead of being ignored. The guard uses RAM-available
  `wc`, not missing `stat`. No settings-volume resizing is required by Rev24.
- Reduced base image to 41,931,006 bytes / 331 LEBs with ordinary XZ SquashFS;
  retained vendor Linux 6.12.94, device tree, matching modules and calibration.
  Network Advanced's heavy tools/libraries are an optional signed ~2.20 MiB APK.
  Its installer preserves installed package versions and package selections;
  install/remove/upgrade hooks update menus without enabling services.
- Added Network → WiFi as WAN and Advanced to the actual menu ordering. WiFi
  WAN integrates with failover and three-link weighted IPv4 load balancing;
  default order remains Cellular, Ethernet, WiFi. WiFi WAN defaults off.
- Matched both pages to Chester Sun/Night styling with symmetrical desktop
  fields, stacked mobile layouts, blue controls and readable status cards.
  Shared stylesheet URLs and cache invalidation are corrected. Pre-existing
  uncommitted palette/header edits are excluded.
- Exact image was flashed locally with retained settings, read back byte-for-
  byte and booted, then passed two controlled stock reboots (one bootloader start each, plus
  100 seconds of continued uptime after each). Calibration and
  password hashes match. Immediately after flashing, forty config files match; the only addition
  was the vendor `modem/boost` whitelist entry. A fan speed setting added later
  during the test window and automatic AT-port discovery refreshes were
  preserved. Config permissions remain unchanged except the optional package
  restricts its private management config to 0600. A generic package conflict file
  from testing was deliberately removed. Saved APs, A&N WiFi WAN HTTPS, LuCI
  and PCI/MHI modem detection passed without a runtime overlay.
- The actual downloadable package passed SNMPv3 monitoring/SET persistence,
  NETCONF monitoring/configuration/authorization/candidate/rollback/persistence,
  and iperf3 TCP upload, reverse and UDP. Test settings were restored. Signed
  public-feed installation completed across RPC restart, preserving other
  packages; management services/listeners remain off by default.
- Recovery instructions and the Rev23 incident are documented in RECOVERY.md.
  Full physical three-WAN testing remains pending because Ethernet upstream
  was deferred. Cellular RF was not tested with antennas removed; K43P physical
  package testing remains pending. No K43P firmware was built or published.


## December 2, 2026 — Optional Network Advanced package

Added signed `chester-network-advanced` to the existing Chester APK feed:
SNMPv3, NETCONF monitoring/configuration and iperf3 are installed on demand.
Management services default off. Existing package signatures/artifacts are
preserved. Authenticated install and unchanged existing package versions verified on
K45P Rev24. SNMPv3 monitoring/SET persistence, NETCONF monitoring/configuration
and rollback, and iperf3 upload/reverse/UDP passed on the physical K45P.
Management listeners remain off after installation. Physical K43P tests remain pending. No new
full firmware is published by this feed update.

Documented the verified Rev23 → Rev22 UART/TFTP recovery, unchanged calibration/settings evidence and required capacity/write/boot checks in `RECOVERY.md`.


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
