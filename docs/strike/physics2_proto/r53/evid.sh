#!/bin/bash
S=$(cd $(dirname $0)/.. && pwd); C=$S/r53/clean; O=$S/r53/chk
cd $C
( nice -n 10 npm test > $O/tests.txt 2>&1; echo "tests exit $?" > $O/tests.exit ) &
( nice -n 10 node /home/user/halfsword/docs/strike/physics2_proto/r23/fp_compare.mjs --root=. --json=$O/fp.json > $O/fp.txt 2>&1; echo "fp exit $?" > $O/fp.exit ) &
wait
