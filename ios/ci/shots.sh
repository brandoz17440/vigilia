#!/bin/bash
# Photographs the app on a simulated iPhone: the App Store pictures, the widgets and the paid styles.
set -u
DEV=$1; APP=$2; OUT=/tmp/vigilia; ID=io.github.brandoz17440.vigilia; mkdir -p $OUT
xcrun simctl status_bar "$DEV" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
xcrun simctl uninstall "$DEV" $ID; xcrun simctl install "$DEV" "$APP" || exit 1
FILE='{"app":"vigilia","kind":"roster","version":1,"exported":"2027-01-02T00:00:00Z","person":"Riley","types":[{"id":"x","name":"Day","label":"D","color":"#2563c9","start":"06:00","len":12}],"patterns":[{"start":"2026-12-01","slots":["x","x","x","x","off","off","off","off"]}],"overrides":{}}'
most() { perl -e 'alarm shift; exec @ARGV' "$@"; }   # most SECONDS command: gives up rather than hang
shot() { local n=$1 s=$2 at=$SECONDS; shift 2; most 60 xcrun simctl terminate "$DEV" $ID 2>/dev/null; most 120 xcrun simctl launch "$DEV" $ID "$@" >/dev/null || { echo "$n: did not open"; return 1; }; sleep "$s"; most 60 xcrun simctl io "$DEV" screenshot --type=png "$OUT/$n.png" 2>/dev/null; echo "$n $((SECONDS - at))s"; }
shot warm 12 -fresh
# at HHMM: the status bar and the app's own sky both show this time
at() { T=$1; xcrun simctl status_bar "$DEV" override --time "$((10#${1:0:2})):${1:2:2}"; }
at 0941; shot store-1-calendar 12 -fresh -demo one -at $T
at 1808; shot store-2-compare 12 -fresh -demo two -withplus -hash compare -at $T
at 0941; shot store-3-notes 14 -fresh -demo one -withpictures -hash notes -at $T
shot store-4-widgets 5 -fresh -widgets
# the app draws the widgets' skies itself, then the sheet shows them
shot x 14 -fresh -demo one -withplus -lookjson '{"theme":"philosophical","who":"paramedic","sex":"f"}'; shot widgets-figure 5 -widgets -lettering sage
shot widgets-simple 5 -fresh -widgets -plain
xcrun simctl ui "$DEV" appearance dark; shot widgets-dark 5 -fresh -widgets; shot dark 6 -fresh -demo one; xcrun simctl ui "$DEV" appearance light
at 0620; shot store-5-figure 12 -fresh -demo one -withplus -at $T -lookjson '{"theme":"philosophical"}'
at 0941; shot store-6-look 12 -fresh -demo two -withplus -hash look -at $T -lookjson '{"theme":"evening","shape":"round"}'
at 0941; shot store-7-picture 9 -fresh -demo one -at $T -js "0;document.getElementById('share-picture').click();"
at 2240; shot store-8-leave 9 -fresh -demo two -withplus -at $T -uijson '{"theme":"dark","noteNext":false}' -js "0;document.querySelector('.leaves').closest('.card').scrollIntoView({block:'start'});window.scrollBy(0,-290);"
at 0941; shot photo 6 -fresh -demo two -withplus -withphoto -lookjson '{"theme":"midnight","photo":true,"blur":3,"dim":35,"shape":"round"}' -uijson '{"theme":"dark"}'
shot look-minimal 6 -fresh -demo two -withplus -lookjson '{"theme":"gum","shape":"minimal","font":"rounded"}'
shot look-serif 6 -fresh -demo two -withplus -lookjson '{"theme":"cockcrow","font":"serif","size":"tall"}'
shot look-mono 6 -fresh -demo two -withplus -lookjson '{"theme":"ink","font":"mono","shape":"square","size":"compact"}' -uijson '{"theme":"dark"}'
shot setup 6 -fresh -demo two -withplus -hash setup
shot set-roster 6 -fresh -demo two -withplus -hash set-roster
shot set-look 6 -fresh -demo two -withplus -hash set-look
shot figure-fire 6 -fresh -demo one -withplus -uijson '{"home":"philosophical"}' -lookjson '{"who":"fire"}'
shot figure-guard 6 -fresh -demo one -withplus -uijson '{"home":"philosophical","theme":"dark"}' -lookjson '{"who":"guard","sex":"f"}'
for w in police fire guard paramedic nurse doctor worker office retail spirit; do shot duty-$w 5 -fresh -demo one -withplus -uijson '{"home":"duty"}' -lookjson "{\"who\":\"$w\"}"; done
shot duty-x 14 -fresh -demo one -withplus -uijson '{"home":"duty"}' -lookjson '{"who":"police"}'; shot widgets-duty 5 -widgets -lettering sage
shot pinned 8 -fresh -demo two -withplus -hash look -js "0;scrollTo(0,900);"
shot notes-scrolled 8 -fresh -demo two -withplus -withpictures -hash notes -js "0;scrollTo(0,30);"
shot pay-marks 8 -fresh -demo one -js "0;Object.assign(state.settings.pay,{mark:'letter',letter:'P',pic:'notes',glow:'#e0a21b'});render();"
shot figure 6 -fresh -demo two -withplus -lookjson '{"theme":"philosophical"}'
shot figure-dark 6 -fresh -demo one -withplus -lookjson '{"theme":"philosophical","who":"police","sex":"f"}' -uijson '{"theme":"dark"}'
shot figure-pick 8 -fresh -demo one -withplus -hash look -lookjson '{"theme":"philosophical","who":"nurse","sex":"m"}' -js "0;document.querySelector('.figures').scrollIntoView({block:'center'});"
shot notes 6 -fresh -demo two -withplus -withpictures -hash notes
shot notes-line-dark 6 -fresh -demo one -withpictures -hash notes -uijson '{"theme":"dark","noteStyle":"line"}'
shot notes-home 8 -fresh -demo one -withpictures -uijson '{"noteLine":true}' -js "0;document.querySelector('.nextnote').scrollIntoView({block:'center'});"
shot simple-two 6 -fresh -demo two -withplus -uijson '{"home":"simple"}'
# build 12: the places, gradients, the opening and themes
for p in "campfire 1808 rise" "city 1808 rise" "spiritual 2240 rise" "spiritual 0620 flame" "lighthouse 1808 rise" "lighthouse 2240 rise" "watchtower 0941 rise" "watchtower 2240 rise" "campfire 2240 rise" "campfire 0941 rise" "city 2240 rise" "city 0941 rise" "cosmos 2240 rise" "cosmos 0941 rise"; do set -- $p; at $2; shot place-$1-$2 6 -fresh -demo one -withplus -at $T -uijson "{\"home\":\"$1\"}" -lookjson "{\"form\":\"$3\",\"sex\":\"f\",\"soar\":\"both\"}"; done
at 0941
for m in drift aurora wave; do shot grad-$m 7 -fresh -demo one -at $T -uijson "{\"bg\":{\"mode\":\"gradient\",\"pattern\":\"none\",\"grad\":{\"cols\":[\"#07203f\",\"#14618a\",\"#4fc3c7\"],\"move\":\"$m\"}}}"; done
shot x 14 -fresh -demo one -withplus -uijson '{"home":"lighthouse"}'; shot widgets-lighthouse 5 -widgets -lettering sage
shot x 14 -fresh -demo one -withplus -uijson '{"home":"spiritual"}' -lookjson '{"form":"meditate"}'; shot widgets-spiritual 5 -widgets -lettering sage
shot theme-qr 8 -fresh -demo two -withplus -uijson '{"home":"lighthouse"}' -hash look -js "0;themeAction('theme-share',{dataset:{}});sheet.view='qr';renderSheet();"
shot theme-share 8 -fresh -demo two -withplus -uijson '{"home":"cosmos"}' -hash look -js "0;themeAction('theme-share',{dataset:{}});"
shot picker 8 -fresh -demo two -withplus -hash look/colours -js "0;document.querySelector('.hue').scrollIntoView({block:'center'});"
shot grad-picker 8 -fresh -demo two -hash look/background -uijson '{"bg":{"mode":"gradient","pattern":"none"}}' -js "0;document.querySelector('.grads').scrollIntoView({block:'center'});"
shot own-theirs 8 -fresh -demo two -withplus -js "0;OWN.j=cleanDesign({home:'cosmos',look:{theme:'evening'},tones:{D:'#b02a4c'}});ui.person='j';render();"
# backgrounds, weather, payday and the guide
shot back-colour 6 -fresh -demo two -withplus -uijson '{"bg":{"mode":"colour","colour":"#7a2e4d","pattern":"mandala","strength":1.8},"glow":{"shared":"#e0a21b","off":"","leave":"","today":""}}'
shot back-soul 6 -fresh -demo one -uijson '{"bg":{"mode":"colour","colour":"#4b3a7a","pattern":"soul","strength":1.8}}'
at 2240; shot weather-rain 6 -fresh -demo one -withplus -at $T -lookjson '{"weather":"rain"}' -uijson '{"theme":"dark"}'
shot weather-snow 6 -fresh -demo one -withplus -lookjson '{"weather":"snow"}' -uijson '{"home":"philosophical"}'
shot rain-payday 7 -fresh -demo one -js "moneyRain();"
shot tip 6 -fresh -demo one -withtips
shot guide 6 -fresh -demo one -hash guide
shot plus 6 -fresh -demo one -hash plus
shot plus-2 8 -fresh -demo one -hash plus -js "0;document.querySelector('[data-feature=weather]').scrollIntoView({block:'center'});"
shot customise 8 -fresh -demo one -withplus -hash look/background -js "0;document.querySelector('.patterns').scrollIntoView({block:'center'});"
# every popup, to see that its buttons are there
pop() { shot "popup-$1" 8 -fresh -demo two "${@:3}" -js "0;${2/FILE/JSON.stringify($FILE)}"; }
pop day "document.querySelector('.grid [data-action=day]:nth-child(9)').click();"
pop type "document.querySelector('[data-action=add-type],[data-action=edit-type]')?.click();" -withplus -hash set-roster
pop pattern "document.querySelector('[data-action=add-pattern]').click();setTimeout(()=>{for(let i=0;i<6;i++)document.querySelectorAll('.palette button')[i>>1].click()},600);" -hash set-roster
pop pay "openPay();" -hash set-payday
pop fill "openFill('a');for(const v of ['D','D','off','N'])document.querySelector('.palette [data-val='+v+']').click();"
pop chapter "openSheet({kind:'chapter',id:'days',play:{}});" -hash guide
pop share "document.querySelector('[data-action=share-open]')?.click();" -withplus -hash set-files
pop file-free "Vigilia.file(FILE);"
pop file-plus "Vigilia.file(FILE);" -withplus
# a roster file opened from outside the app
printf '%s' "$FILE" > "/tmp/Riley roster.vigilia"
shot x 5 -fresh -demo one; C=$(xcrun simctl get_app_container "$DEV" $ID data); cp "/tmp/Riley roster.vigilia" "$C/Documents/r.vigilia" 2>/dev/null || { mkdir -p "$C/Documents"; cp "/tmp/Riley roster.vigilia" "$C/Documents/r.vigilia"; }
xcrun simctl openurl "$DEV" "file://$C/Documents/r.vigilia"; sleep 9; xcrun simctl io "$DEV" screenshot --type=png $OUT/opened-file.png 2>/dev/null
# a backup from the web version, which is plain .json
shot x 5 -fresh; C=$(xcrun simctl get_app_container "$DEV" $ID data); mkdir -p "$C/Documents"
printf '%s' '{"app":"shift-roster","version":1,"exported":"2026-12-28T00:00:00Z","data":{"people":[{"id":"r","name":"Riley"},{"id":"a","name":"Alex"}],"types":[{"id":"x","name":"Day","label":"D","color":"#2563c9","start":"06:00","len":12}],"patterns":{"r":[{"start":"2026-12-01","slots":["x","x","off","off"]}]}}}' > "$C/Documents/roster-backup-2026-12-28.json"
xcrun simctl openurl "$DEV" "file://$C/Documents/roster-backup-2026-12-28.json"; sleep 9; xcrun simctl io "$DEV" screenshot --type=png $OUT/opened-web-backup.png 2>/dev/null
rm -f $OUT/warm.png $OUT/x.png
# build 13: Appearance's tabs, hours, Apple Calendar, and the text size set in the iPhone's settings
for t in look colours background motion calendar themes; do shot tab-$t 7 -fresh -demo two -withplus -hash look/$t; done
for h in week month pay; do shot hours-$h 7 -fresh -demo one -uijson "{\"hours\":{\"on\":true,\"span\":\"$h\",\"cut\":1}}" -js "0;document.querySelector('#hours').scrollIntoView({block:'center'});"; done
shot set-cal 7 -fresh -demo two -withplus -hash set-cal -uijson '{"cal":{"on":true,"leave":true,"who":[]}}'
for z in extra-extra-extra-large accessibility-extra-large; do xcrun simctl ui "$DEV" content_size $z; sleep 2; shot text-$z-calendar 7 -fresh -demo two -withplus; shot text-$z-setup 7 -fresh -demo two -withplus -hash setup; shot text-$z-motion 7 -fresh -demo two -withplus -hash look/motion; done; xcrun simctl ui "$DEV" content_size large
# iOS ends the page when memory runs short: Vigilia should come back on the same screen, and keep still the second time
shot page-before 9 -fresh -demo two -withplus -hash look -uijson '{"home":"spiritual"}'
for n in 1 2; do pkill -9 -f 'com.apple.WebKit.WebContent'; sleep 14; xcrun simctl io "$DEV" screenshot --type=png $OUT/page-ended-$n.png 2>/dev/null; done
