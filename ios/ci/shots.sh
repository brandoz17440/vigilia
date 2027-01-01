#!/bin/bash
# Memory only: changes Spiritual's settings over and over and notes what the page's process holds
set -u
DEV=$1; APP=$2; OUT=/tmp/vigilia; ID=io.github.brandoz17440.vigilia; mkdir -p $OUT
xcrun simctl uninstall "$DEV" $ID; xcrun simctl install "$DEV" "$APP" || exit 1
mem() { for P in $(pgrep -f 'com.apple.WebKit.(WebContent|GPU)'); do N=$(ps -o command= -p $P | grep -oE 'WebContent|GPU' | head -1); F=$(sudo footprint -p $P 2>/dev/null | grep -iE 'footprint:' | head -1 | sed -E 's/.*[Ff]ootprint: *//'); echo "  $1s $N $P rss $(ps -o rss= -p $P | awk '{print int($1/1024)}')MB footprint $F"; done; }
go() { # name home js
  echo "== $1"; xcrun simctl terminate "$DEV" $ID 2>/dev/null; sleep 2
  xcrun simctl launch "$DEV" $ID -fresh -demo two -withplus -hash look -uijson "{\"home\":\"$2\"}" -js "$3" >/dev/null; sleep 4; mem 4
  for t in 10 16 22 28 40 60; do sleep $([ $t -le 28 ] && echo 6 || echo $([ $t = 40 ] && echo 12 || echo 20)); mem $t; done
  xcrun simctl io "$DEV" screenshot --type=png "$OUT/mem-$1.png" 2>/dev/null; }
free() { xcrun simctl spawn "$DEV" notifyutil -p org.WebKit.lowMemory; sleep 5; echo "  after iOS asks for memory back:"; mem free; }
go tapping spiritual "0;let n=0;const B=['[data-k=form][data-v=rise]','[data-k=soar][data-v=rise]','[data-k=sex][data-v=f]','[data-k=form][data-v=bodyflame]','[data-k=soar][data-v=both]','[data-k=form][data-v=flame]','[data-k=soar][data-v=drift]','[data-k=form][data-v=meditate]','[data-k=sex][data-v=m]','[data-k=soar][data-v=stay]'];setInterval(()=>{const b=document.querySelector(B[n++%B.length]);if(b)b.click()},700);"; free
go looks first "0;let n=0;const B=['spiritual','lighthouse','city','cosmos','campfire','watchtower','philosophical','duty','first'];setInterval(()=>{const b=document.querySelector('[data-action=home][data-v='+B[n++%B.length]+']');if(b)b.click()},900);"; for t in 100 140 180; do sleep 40; mem $t; done; xcrun simctl io "$DEV" screenshot --type=png "$OUT/mem-looks-late.png"; free
# what happens when iOS ends the page: once, and again straight after
xcrun simctl terminate "$DEV" $ID; xcrun simctl launch "$DEV" $ID -fresh -demo two -withplus -hash look -uijson '{"home":"spiritual"}' >/dev/null; sleep 9
xcrun simctl io "$DEV" screenshot --type=png "$OUT/end-0.png"; pkill -9 -f 'com.apple.WebKit.WebContent'; sleep 9; xcrun simctl io "$DEV" screenshot --type=png "$OUT/end-1.png"; pkill -9 -f 'com.apple.WebKit.WebContent'; sleep 9; xcrun simctl io "$DEV" screenshot --type=png "$OUT/end-2.png"
xcrun simctl terminate "$DEV" $ID; xcrun simctl launch "$DEV" $ID -fresh -demo two -withplus -hash look -uijson '{"home":"duty"}' -js "0;scrollTo(0,300);setTimeout(()=>{const t=[...document.querySelectorAll('img[data-th]')].map(i=>i.src.slice(0,5)+i.naturalWidth).join(' ');showToast(t,false);setTimeout(()=>showToast(t,false),1900);setTimeout(()=>showToast(t,false),3800)},1500);" >/dev/null; sleep 11
xcrun simctl io "$DEV" screenshot --type=png "$OUT/blobs.png"
true
