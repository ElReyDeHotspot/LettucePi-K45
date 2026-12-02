# K45P UART/TFTP recovery

Verified on a Misectel M02K45 / Chester K45P on December 2, 2026. This
procedure restored a unit that stopped booting after Rev. 23 to Rev. 22.
Calibration, bootloader partitions and the surviving settings volume were
preserved. Rev. 23 was withdrawn; do not install it from Git history.

## What failed

UART reported `Volume fit not found!`. U-Boot was intact and attempted its
automatic TFTP fallback, which failed because its configured server was absent.
Linux had not booted. The surviving UBI settings volume was readable.

The withdrawn image was 44,757,246 bytes and required 353 logical eraseblocks.
Only 338 firmware eraseblocks were available while the existing settings
volume remained allocated. Original upgrade stderr was not captured, so the
reason that volume remained allocated has not been proven. A valid image and a
successful `sysupgrade -T` do **not** prove allocation, write or boot success.

## Connect and capture UART

Use a compatible TTL UART adapter, with the board's logic voltage verified.
Connect adapter RX to router TX, adapter TX to router RX, and GND to GND.
Power the router through its normal power input; leave UART power pins unused.
Capture at **115200 baud, 8 data bits, no parity, 1 stop bit, no flow control**.
The Windows adapter was COM11 during this test; your port can differ.

Both TX and RX are needed to interrupt boot. Stop at the U-Boot menu and enter
the command prompt. Do not select reset, bootloader-update or automatic
NAND-writing menu items.

## Boot matching recovery Linux into RAM

Use the matching vendor K45P initramfs recovery image, not another model's
image. The exact recovery image used in this test was:

* Size: **20,189,184 bytes**
* SHA-256: `4fed0c33a268fdf6d5376613c5c02644a5c44740d17e2d6b53b7fbddb0963f7d`

Run a local read-only TFTP server on the directly connected Ethernet adapter.
Give the router and server temporary addresses in the same subnet. U-Boot
`setenv` changes are temporary unless saved; **do not run `saveenv`**.
Substitute your actual router/server addresses below:

```text
setenv ipaddr ROUTER_TEMP_IP
setenv serverip SERVER_ETHERNET_IP
setenv netmask YOUR_SUBNET_MASK
setenv tftpblocksize 1468
tftpboot 0x50000000 chester-k45p-ram-recovery.itb
hash sha256 0x50000000 0x1341000
```

Check the transferred size and hash before continuing. Boot the recovery
shell without normal startup scripts:

```text
setenv bootargs console=ttyS0,115200n1 pci=pcie_bus_perf rdinit=/bin/sh
bootm 0x50000000
```

Wait for the shell. PCIe initialization takes time. This shell bypasses normal
services and has no automatic LAN/DHCP/SSH setup. Mount proc/sysfs, populate
device nodes from their **current sysfs major/minor values**, and configure
only the temporary LAN connection. Do not start factory initialization scripts.
Send short UART commands individually; large pasted command lines can lose
characters while kernel messages are being printed.

## Back up before writing

Read `/proc/mtd`, UBI names/IDs and `ubinfo -a` on the actual unit. The tested
map was `bl2`, `u-boot-env`, `factory`, `fip`, `woem`, `ledeinfo`, then `ubi`.
Do not assume another unit has identical numbering.

Copy raw backups of the calibration/factory partition, bootloader/environment
partitions and all surviving UBI data volumes to a private computer. Verify
device and computer hashes. Mount `rootfs_data` **read-only** to inspect and
archive settings. Backups contain credentials and device identities: never
commit or upload them. Never restore calibration from another router.

Do not run `ubiformat`, erase factory/bootloader partitions, delete settings,
or resize volumes to make an image fit. A resize needs a separate backed-up,
validated migration. If settings are missing or damaged, stop and assess them.

## The verified missing-FIT repair

The tested unit had `ubootenv` ID 0, `ubootenv2` ID 1, `rootfs_data` ID 3,
and **no** `fit` ID 2. Its 126,976-byte LEB size and 338 available LEBs were
sufficient for the published Rev. 22 image:

* [Rev. 22 firmware](firmware/LettucePi-K45P-1.0.22-sysupgrade.itb)
* Size: **42,901,758 bytes**
* SHA-256: `e24caa121bc70417be760825714872ef6ef68208324e83692251237e6ce4a2e5`

After backups, identity, capacity and the RAM copy's hash were checked, the
repair created **only the missing `fit` volume** and wrote Rev. 22 into it.
For that exact verified layout, the write operations were:

```sh
ubimkvol /dev/ubi0 -n 2 -N fit -s 42901758
ubiupdatevol /dev/ubi0_2 /tmp/chester-k45p-rev22.itb
```

These are recovery writes, not general upgrade commands. Do not run them if
`fit` already exists, IDs/capacity differ, or backups/hash checks are incomplete.
Create the new device node from sysfs if the RAM shell has no device manager.
Read back exactly 42,901,758 bytes and verify its SHA-256. Recheck the hashes
of every preserved partition and volume before rebooting.

The test confirmed byte-identical bootloader/calibration partitions, both UBI
environment volumes and `rootfs_data` immediately after repair. A normal reboot
then loaded Rev. 22 from NAND; LuCI, saved WiFi APs, A&N WiFi WAN and PCI modem
detection worked. Cellular throughput was not tested with antennas removed.

## Required release checks

Before any future full release, check live UBI allocation **before erasing**;
stop on failed volume removal/write; verify image and flash readback hashes;
and perform an actual retained-settings flash, NAND boot and subsequent reboot.
Keep format validation, extracted-image tests and physical boot evidence separate.
Preserve vendor kernel, DTB, matching modules, calibration and signing trust.

## Rev24 follow-up verification — December 2, 2026

Rev24 build `202612021309` is 41,931,006 bytes / 331 LEBs and fits without
resizing the settings volume. SHA-256:
`b65e7d5f2dda8a1725469f0ba871e5be7bef20bcf1fcd04790f3a77e11b97976`.
The exact image was flashed with settings retained, read back, and booted from
NAND. Calibration/password hashes match the backup. Config permissions are
preserved except the optional package restricts its private management config
from 0644 to 0600.
Two subsequent controlled stock reboots each had one UART bootloader start,
followed by 100 seconds of continued uptime. WiFi APs, A&N WiFi WAN HTTPS,
LuCI and PCI/MHI detection passed. No new storage, memory or panic errors appeared.
SNMP/NETCONF/iperf3 are downloadable and disabled by default; authenticated
public-feed installation and protocol/configuration tests passed. Full physical
three-WAN testing, cellular RF with antennas installed and a fresh USB-mode
test on Rev24 remain separate outstanding checks.


## REV25 follow-up — December 2, 2026

REV25 uses the same 331-LEB capacity as REV24. It preserves vendor kernel,
device tree, matching modules and per-device calibration. An untouched reference
unit confirmed the shipping ImmortalWrt25.12.1 / Linux6.12.94 vendor base and
normal watchdog defaults (30s timeout, 5s feed); the watchdog was not changed.

A supplied older May2026 vendor image has a different NAND partition map: its
UBI starts at0x780000 rather than0x7c0000, overlapping the newer map's reserved
woem/ledeinfo ranges. Do not treat it as an interchangeable recovery base. The
local comparison retained verified backups; both reserved regions and calibration
were checked unchanged, and the unit returned through a verified RAM recovery.

Returning from that smaller vendor image required an explicitly backed-up,
RAM-only allocation migration, not shrinking a mounted UBIFS filesystem. The
settings volume and boot environments were privately backed up and hash-verified;
all restored file contents/owners/modes were checked. A restored overlay must be
marked ready before first boot, otherwise initialization can regenerate identity
files. Original password and SSH host keys were restored and verified across
subsequent boot. These are recovery procedures, not a new automatic resize path.

The restored REV25 image passed normal NAND boot, exact readback and two normal
reboots with continued uptime. Earlier intermittent extra startup resets were
also observed with vendor firmware; no specific watchdog root cause or fix is
claimed. Private keys, credentials, per-unit backups and raw UART logs are not
included in this repository.
