#!/bin/bash
# Memory only: changes Spiritual's settings over and over and notes what the page's process holds
set -u
DEV=$1; APP=$2; OUT=/tmp/vigilia; ID=io.github.brandoz17440.vigilia; mkdir -p $OUT
xcrun simctl uninstall "$DEV" $ID; xcrun simctl install "$DEV" "$APP" || exit 1
mem() { for P in $(pgrep -f 'com.apple.WebKit.(WebContent|GPU)'); do N=$(ps -o command= -p $P | grep -oE 'WebContent|GPU' | head -1); F=$(sudo footprint -p $P 2>/dev/null | grep -iE 'footprint:' | head -1 | sed -E 's/.*[Ff]ootprint: *//'); echo "  $1s $N $P rss $(ps -o rss= -p $P | awk '{print int($1/1024)}')MB footprint $F"; done; }
det() { P=$(pgrep -f 'com.apple.WebKit.WebContent' | head -1); echo "  -- $1"; sudo footprint -p $P 2>/dev/null | grep -E "^ +[0-9.]+ [KMG]B" | head -14; }
go() { echo "== $1"; xcrun simctl terminate "$DEV" $ID 2>/dev/null; sleep 2
  xcrun simctl launch "$DEV" $ID -fresh -demo two -withplus -hash look -uijson "{\"home\":\"$2\"}" -js "$3" >/dev/null; sleep 12; det 12s; sleep 75; det 87s; xcrun simctl spawn "$DEV" notifyutil -p org.WebKit.lowMemory; sleep 5; det freed; }
go warm first "0;"
go all first "0;let n=0;const B=['spiritual','lighthouse','city','cosmos','campfire','watchtower','philosophical','duty','first'];setInterval(()=>{const b=document.querySelector('[data-action=home][data-v='+B[n++%B.length]+']');if(b)b.click()},900);"; for t in 100 140 180; do sleep 40; mem $t; done; xcrun simctl io "$DEV" screenshot --type=png "$OUT/mem-looks-late.png"
go nosky first "0;const pi=putIn;putIn=()=>{};let n=0;const B=['spiritual','lighthouse','city','cosmos','campfire','watchtower','philosophical','duty','first'];setInterval(()=>{const b=document.querySelector('[data-action=home][data-v='+B[n++%B.length]+']');if(b)b.click()},900);"; for t in 100 140 180; do sleep 40; mem $t; done; xcrun simctl io "$DEV" screenshot --type=png "$OUT/mem-looks-late.png"
go skyonly first "0;let n=0;const B=['spiritual','lighthouse','city','cosmos','campfire','watchtower','philosophical','duty','first'];setInterval(()=>{ui.home=B[n++%B.length];renderBack()},900);"
go simple first "0;let n=0;setInterval(()=>{render()},900);"
