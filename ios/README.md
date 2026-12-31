# Vigilia, the iPhone app

A shift roster calendar. Free, with one purchase: Vigilia Plus.

| Free | Vigilia Plus, A$0.99 once |
| --- | --- |
| Calendar, repeating and filled-in rosters, shift types, notes with pictures, leave list, payday, backgrounds and glow colours | Add other people and compare rosters |
| Shift reminders | Compare leave |
| Home Screen and Lock Screen widgets | Send a roster to someone, back up and restore |
| Roster pictures: week, month, 3, 6 or 12 months | Themes, photo background, calendar styles, fonts, app icons |

You need no Mac. GitHub builds, signs and uploads the app.

## Your steps

**Before you sell**

1. Get any approval your employer needs for an outside business, in writing.
2. Get an ABN and register it for GST. Apple requires both from Australian developers who sell.

**In your Apple Developer account**, https://developer.apple.com/account

3. Under Identifiers, press + and choose **App Groups**. Register `group.io.github.brandoz17440.vigilia`.
4. Press + again, choose **App IDs**, then App. Register these two. Tick **App Groups** on each. Once both are registered, open each one again, press **Configure** beside App Groups, tick the group from step 3, then Continue, Assign, Done. Ticking App Groups alone isn’t enough.
   - `io.github.brandoz17440.vigilia`
   - `io.github.brandoz17440.vigilia.widgets`

**In App Store Connect**, https://appstoreconnect.apple.com

5. Under Business, sign the **Paid Apps Agreement**, then add your bank account, the US tax form, and your ABN with proof of GST registration. Purchases don’t work, even in testing, until this says Active.
6. Under Apps, press + and New App. Platform iOS, name `Vigilia: Shift Roster`, language English (Australia), the first ID from step 4, SKU `vigilia`.
7. In the app, open In-App Purchases and press +. Choose **Non-Consumable**.
   - Reference name `Vigilia Plus`, product ID `io.github.brandoz17440.vigilia.plus`. The ID must match exactly.
   - Price A$0.99, with Australia as the base country.
   - Name and description from `Store/listing.md`. Review picture: `Store/screenshots/purchase.png`.
8. Enrol in the App Store Small Business Program, which halves Apple’s cut to 15%: https://developer.apple.com/app-store/small-business-program/

**In GitHub**

9. Add the four secrets the letters app uses to this repository: `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_PRIVATE_KEY`. Type them into GitHub yourself, and never into a chat.
10. Actions, “Vigilia, upload to Apple”, Run workflow. It checks the keys and the steps above with Apple first, and says what to fix.

**Then**

11. Install it from TestFlight. An upload with **tester** ticked has a switch in Setup, About that opens Vigilia Plus, and goes to the outside testers with your **notes** once Apple approves it. Untick **tester** for the App Store build: it has no switch and isn’t given to the outside testers.
12. Fill in the listing from `Store/listing.md`. On the version page, under In-App Purchases, **select Vigilia Plus** so Apple reviews it with the app. The first purchase can’t go in by itself.
13. Under Pricing and Availability, untick the EU countries unless you want your contact details on the store page there. Then press Add for Review.

## For whoever works on the code

| Path | Holds |
| --- | --- |
| `web/` | The calendar: plain HTML, CSS and JavaScript, bundled in the app |
| `App/` | The Swift app: web view, purchase, reminders, sharing, photo |
| `Widget/`, `Shared/` | The widgets, and the roster file they read |
| `Tests/`, `UITests/` | Purchase, refund, dates, reminders, and using the app by hand |
| `ci/` | Icons, photographs, and the stand-in signature that keeps the App Group |
| `Vigilia.storekit` | Apple’s test store, for the purchase tests |

Backups from the older web version (`roster-backup-….json`, marked `"app": "shift-roster"`) import without Vigilia Plus. `readFile` in `web/files.js` tells the two kinds apart.

The page works out the next 400 days and hands them to the app, so the widgets and reminders always match the calendar.
Pushing a change in `ios/` to `main` builds and tests everything. Photographs land on the `ios-shots` branch.
