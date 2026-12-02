# Optional Chester Network Advanced

`chester-network-advanced` adds the Network → Advanced page with SNMPv3,
NETCONF over SSH and iperf3. Monitoring and the validated configuration
operations are included. Services stay disabled until explicitly configured;
no passwords, controller keys, host keys or kernel modules are included.

```sh
apk update
apk add chester-network-advanced
```

K43P uses its existing `chesterAPK` feed. K45P Rev24 is being tested locally
with this feed configured; older K45P images need the public feed key and
repository configured first. Both feeds use the existing Chester signing key,
not a replacement key. Its public-key DER SHA-256 is
`de2d8441e32ed611641166c484e8681fbe4efca61d44be5042f79c4f18e8ad16`.
The private key is never included in Git or a router image.

The package bundles the pinned management user-space libraries listed in
`chester-network-advanced/components.json`, independent of vendor kernels.
Do not install another router's kernel modules from a package feed.
Current download size is approximately 2.20 MiB. Physical K43P testing remains
pending; firmware images are not changed by publishing this package.

Remove with `apk del chester-network-advanced`. It stops management services
and restores the lightweight ROM installer where the firmware includes it.
Private management configuration is retained by the normal protected `/etc`
configuration rules; removal does not erase router network settings.
