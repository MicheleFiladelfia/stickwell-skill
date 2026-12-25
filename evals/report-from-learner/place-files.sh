#!/usr/bin/env bash
set -eu
here="$(dirname "$0")"
cp -R "$here/../../assets/starter" site
cp "$here/files/report.txt" .
# a wrong key, as a learner would meet it: the reason below it says the opposite
sed "s/on which a scar looks like a tumour', 1, /on which a scar looks like a tumour', 0, /" site/js/content/01-base-rates.js > site/js/content/tmp.js
mv site/js/content/tmp.js site/js/content/01-base-rates.js
