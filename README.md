# Chester K45P

Custom firmware and OTA updates for the Chester K45P.

## Specifications

| Component | Specification |
| --- | --- |
| Processor | MediaTek MT7988D, up to 1.8 GHz |
| Memory (RAM) | 1 GB |
| Flash Storage | 128 MiB Winbond SPI NAND |
| Default Gateway Address | 192.168.100.1 |
| Cellular modem | Quectel RM551E-GL |
| Cellular modes | 5G SA, 5G NSA, LTE |
| SIM slots | Dual SIM |
| 2.5Gbps WAN/LAN | 1 x RJ45 port, switchable WAN or LAN |
| LAN | 3 x 1Gbps |
| Wi-Fi Standard | Wi-Fi 7 (IEEE 802.11be), dual-band |
| Wi-Fi Chipset | MediaTek MT7992 |
| Wi-Fi Antennas | 4 antennas |
| 2.4 GHz Wi-Fi | 2×2 MIMO, up to 40 MHz channel width |
| 5 GHz Wi-Fi | 3×3 MIMO, up to 160 MHz channel width |
| Firmware | LP-OpenWrt25 |

## Features

- Live cellular overview, native QModem SIM selection and failover, and provider-aware band/tower scans.
- Failover, load balancing and isolated Guest Wi-Fi.
- Live Traffic, Block Lists, Cloudflare and DMZ.
- Built-in Ookla and M-Lab speed tests.
- Wi-Fi 7 with optional separate MLO, VLANs, fan control, TTL/HL and terminal.
- Sun/Night themes and signed OTA updates.

## Firmware

**Rev. 28 · v1.0.28 · Linux 6.12.94** is for K45P routers reporting `misectel,m02k45`. Routers running Linux 6.12.120 use a separate update channel.

[Download Rev. 28](https://raw.githubusercontent.com/ElReyDeHotspot/LettucePi-K45/main/firmware/LettucePi-K45P-1.0.28-sysupgrade.itb) ·
[Image signature](firmware/LettucePi-K45P-1.0.28-sysupgrade.itb.sig) ·
[Release manifest](firmware/latest.json) ·
[Verification record](integrations/releases/rev28-validation.json)

After upgrading, check both profiles under **Cellular → APN**. Correct any APN saved to the wrong slot by older firmware. A blank SIM 2 APN uses SIM 1’s profile. Review automatic switching under **SIM Selection → SIM Failover**.

Use **Overview → Update** to install updates. Rev. 20 enables small signed app updates.
Earlier releases receive the latest full revision through their existing OTA path; keep settings enabled.
If an app-enabled router offers only an app update, install the signed discovery
repair first, reconnect, then check again for the latest REV. No SSH is needed.
For fresh vendor routers, run [Update-K45P.cmd](scripts/Update-K45P.cmd).
The Windows installer erases saved settings.

Router address: `192.168.100.1` · Login: `root` / `admin`.
For K45P hardware only (`misectel,m02k45`). Vendor Linux 6.12.94 is retained.

## Build

Use Linux/WSL with FIT, SquashFS, Node.js with Acorn (`node-acorn`), apk-tools 3 and OpenWrt fwtool:

```sh
APK_TOOLS=/path/to/apk3 FWTOOL=/path/to/fwtool \
  bash scripts/build.sh /path/to/K45-original-25.12.1.itb /var/tmp/k45p-build-new
```

[Changelog](CHANGELOG.md) · [Base provenance](provenance.json) · [Release verification](firmware/SECURITY.md)

## Recovery

[Verified K45P UART/TFTP recovery to Rev. 22](RECOVERY.md), preserving calibration and surviving settings.
