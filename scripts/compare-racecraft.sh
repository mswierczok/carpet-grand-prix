#!/bin/sh
set -eu
version=${1:?Pass 2 or 3}
run() { node scripts/measure-racecraft.js "$version" "$@"; }
case ${2:-all} in
  a)
    run bahrain 42 back,ten,mid,front,loss,ai,nohelp,nowake,solo,tape
    run bahrain 4171 back,ten,mid
    run france,england,russia 42,4171 back
    run france,england,russia 42 solo,noitems
    ;;
  b)
    run canada,korea 42,4171 back,mid
    run italy,japan 42,4171 back,front
    run canada,korea,italy,japan 42 solo
    run korea,japan 42 tape
    ;;
  all) sh "$0" "$version" a; sh "$0" "$version" b ;;
  *) exit 1 ;;
esac
