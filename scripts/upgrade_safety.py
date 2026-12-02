"""Exact reviewed fail-safe ordering for K45P UBI volume removal."""
OLD='''	# kill volumes
	[ "$kern_ubivol" ] && ubirmvol /dev/$kern_ubidev -N "$CI_KERNPART" || :
	[ "$root_ubivol" ] && ubirmvol /dev/$root_ubidev -N "$CI_ROOTPART" || :
	[ "$data_ubivol" ] && ubirmvol /dev/$root_ubidev -N rootfs_data || :
'''
NEW='''	# K45P: stop on a busy settings volume while working firmware still exists.
	if [ "$(board_name)" = "misectel,m02k45" ]; then
		if [ "$data_ubivol" ]; then
			ubirmvol /dev/$root_ubidev -N rootfs_data || {
				echo "Settings volume could not be released; existing firmware was not removed." >&2
				return 1
			}
		fi
		if [ "$root_ubivol" ]; then
			ubirmvol /dev/$root_ubidev -N "$CI_ROOTPART" || return 1
		fi
		if [ "$kern_ubivol" ]; then
			ubirmvol /dev/$kern_ubidev -N "$CI_KERNPART" || return 1
		fi
	else
'''+OLD+'''	fi
'''
def patch_nand(text):
 assert text.count(OLD)==1
 return text.replace(OLD,NEW,1)
def unpatch_nand(data):
 old,new=OLD.encode(),NEW.encode()
 if new in data:
  if data.count(new)!=1:raise ValueError('Unexpected NAND safety hook count')
  return data.replace(new,old,1)
 return data
