#!/bin/sh
# Read-only check. Never count rootfs_data or environment volumes as free space.
chester_fit_space_check() {
 local image="$1" sys="${2:-/sys/class/ubi}" u fit reserved free leb size need found=0
 [ -f "$image" ] || { echo 'Firmware file is missing.' >&2; return 1; }
 size=$(wc -c < "$image") || return 1
 case "$size" in ''|*[!0-9]*) return 1;; esac
 [ "$size" -gt 0 ] || return 1
 for u in "$sys"/ubi[0-9]*; do
  [ -f "$u/avail_eraseblocks" ] || continue
  for fit in "${u}"_[0-9]*; do
   [ -f "$fit/name" ] || continue
   [ "$(cat "$fit/name")" = fit ] || continue
   found=$((found+1))
   free=$(cat "$u/avail_eraseblocks")
   leb=$(cat "$u/eraseblock_size")
   reserved=$(cat "$fit/reserved_ebs")
   case "$free:$leb:$reserved" in *[!0-9:]*|:*|*::*|*:) echo 'Cannot determine firmware allocation.' >&2; return 1;; esac
   [ "$leb" -gt 0 ] || return 1
   need=$(((size+leb-1)/leb))
   if [ "$need" -gt "$((free+reserved))" ]; then
    echo "Upgrade stopped before erasing firmware: needs $need eraseblocks; $((free+reserved)) are available without resizing saved settings." >&2
    return 1
   fi
  done
 done
 [ "$found" = 1 ] || { echo 'Cannot uniquely identify the existing firmware volume; upgrade stopped.' >&2; return 1; }
}
