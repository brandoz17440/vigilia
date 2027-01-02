import StoreKitTest
import XCTest

/// Uses the app the way a person would, and photographs it. Pictures land in /tmp/vigilia.
final class VigiliaUITests: XCTestCase {
    private var app: XCUIApplication!
    private var store: SKTestSession!
    override func setUpWithError() throws {
        continueAfterFailure = false
        try? FileManager.default.createDirectory(atPath: "/tmp/vigilia", withIntermediateDirectories: true)
        store = try SKTestSession(configurationFileNamed: "Vigilia")
        store.resetToDefaultState(); store.disableDialogs = true; store.clearTransactions()
        app = XCUIApplication()
    }
    override func tearDown() { if let r = testRun, r.failureCount > 0 { let n = name.filter(\.isLetter); shot("fail-\(n)"); try? app.debugDescription.write(toFile: "/tmp/vigilia/fail-\(n).txt", atomically: true, encoding: .utf8) }; store.clearTransactions() }
    private func start(_ args: String...) { app.launchArguments = args; app.launch(); XCTAssertTrue(button("Picture").waitForExistence(timeout: 40), "the page didn’t load"); sleep(1) }
    private func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "/tmp/vigilia/\(n).png")) }
    private func button(_ t: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", t)).firstMatch }
    private func tap(_ t: String, _ line: UInt = #line) { let b = button(t); XCTAssertTrue(b.waitForExistence(timeout: 12), "no “\(t)” button", line: line); b.tap() }
    private func tab(_ t: String, _ line: UInt = #line) { let l = app.webViews.links[t].firstMatch; XCTAssertTrue(l.waitForExistence(timeout: 12), "no “\(t)” tab", line: line); l.tap(); sleep(1) }
    /// Taps a box and waits for the keyboard before typing, which a slow Mac can take a few seconds to bring up
    private func type(_ text: String, into box: XCUIElement, _ line: UInt = #line) {
        for _ in 1...3 { box.tap(); if app.keyboards.firstMatch.waitForExistence(timeout: 6) { break } }
        XCTAssertTrue(app.keyboards.firstMatch.exists, "the keyboard didn’t come up", line: line); sleep(1); box.typeText(text)
    }
    /// Opens one part of Setup
    private func section(_ t: String, _ line: UInt = #line) { tab("Setup"); let l = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH %@", t)).firstMatch; XCTAssertTrue(l.waitForExistence(timeout: 12), "no “\(t)” in Setup", line: line); l.tap(); sleep(1) }
    private func sees(_ t: String, _ s: TimeInterval = 12) -> Bool { app.webViews.descendants(matching: .any).matching(NSPredicate(format: "(elementType == %d OR elementType == %d) AND label CONTAINS[c] %@", XCUIElement.ElementType.staticText.rawValue, XCUIElement.ElementType.button.rawValue, t)).firstMatch.waitForExistence(timeout: s) }

    func test1SettingUpFromNothing() {
        start("-fresh"); shot("first-run")
        // The optional tour: practise a pattern, put leave on a day, and finish by starting the real set-up
        tap("See how it works"); XCTAssertTrue(sees("Start with your shifts")); sleep(1); shot("tour-1"); tap("Next")
        XCTAssertTrue(sees("Tap out one cycle")); for v in ["Day", "Day", "Night", "Off", "Off"] { app.webViews.buttons[v].firstMatch.tap() }
        XCTAssertTrue(sees("5-day cycle")); sleep(1); shot("tour-2"); tap("Next")
        XCTAssertTrue(sees("Change a day")); button(": Night").tap(); XCTAssertTrue(sees("1 day of leave")); sleep(1); shot("tour-3"); tap("Next")
        XCTAssertTrue(sees("Let your iPhone keep watch")); sleep(1); shot("tour-4"); tap("Next")
        XCTAssertTrue(sees("there’s more")); sleep(1); shot("tour-5"); tap("Set up my roster")
        XCTAssertTrue(app.webViews.textFields["Name"].firstMatch.waitForExistence(timeout: 12), "the tour should lead into adding a name"); tap("Cancel"); sleep(1)
        tap("Add name")
        let name = app.webViews.textFields["Name"].firstMatch; XCTAssertTrue(name.waitForExistence(timeout: 12), "Add name didn’t open"); sleep(1)
        type("Sam", into: name); shot("keyboard-name")
        XCTAssertTrue(name.isHittable, "the name box is hidden by the keyboard")
        if app.toolbars.buttons["Done"].exists { app.toolbars.buttons["Done"].tap() }
        tap("Save"); sleep(1)
        tap("Add type"); let t = app.webViews.textFields["Name"].firstMatch; XCTAssertTrue(t.waitForExistence(timeout: 8)); sleep(1); type("Night", into: t); shot("keyboard-type")
        if app.toolbars.buttons["Done"].exists { app.toolbars.buttons["Done"].tap() }
        tap("Save"); sleep(1); shot("after-type")
        app.terminate(); app.launchArguments = []; app.launch(); sleep(3); section("Rosters and shifts")
        XCTAssertTrue(sees("Sam")); XCTAssertTrue(sees("Night"), "what you enter should still be there after a restart"); shot("after-restart")
    }

    func test2BuyingPlus() throws {
        start("-fresh", "-demo", "one"); shot("free-calendar")
        tab("Compare"); shot("free-compare")
        tap("Unlock with Vigilia Plus"); XCTAssertTrue(button("Unlock for").waitForExistence(timeout: 25), "no price from the store"); sleep(1); shot("paywall")
        XCTAssertTrue(button("Unlock for").label.contains("0.99"))
        button("Unlock for").tap()
        XCTAssertTrue(button("Add person").waitForExistence(timeout: 25), "Compare should unlock by itself once paid"); sleep(2); shot("bought")
        XCTAssertFalse(button("Restore purchase").exists, "the purchase screen should close"); XCTAssertFalse(button("Unlock with Vigilia Plus").exists)
        app.terminate(); app.launchArguments = []; app.launch(); sleep(3); section("Rosters and shifts"); XCTAssertTrue(button("Add person").waitForExistence(timeout: 10), "should stay unlocked after a restart")
        let t = try XCTUnwrap(store.allTransactions().first); try store.refundTransaction(identifier: t.identifier)
        app.terminate(); app.launch(); sleep(4); section("Rosters and shifts"); XCTAssertTrue(button("Add someone else").waitForExistence(timeout: 15), "a refund should lock it again")
    }

    func test3SharingAPicture() {
        start("-fresh", "-demo", "one"); tap("Picture"); sleep(2); shot("picture"); tap("Share picture")
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 20) || app.navigationBars["UIActivityContentView"].waitForExistence(timeout: 5), "the share sheet didn’t open"); sleep(2); shot("picture-share")
    }

    func test4EditingANoteWithTheKeyboard() {
        start("-fresh", "-demo", "one")
        let note = button("Edit note"); XCTAssertTrue(note.waitForExistence(timeout: 10)); note.tap(); sleep(2); shot("keyboard-note")
        let box = app.webViews.textViews["Note"].firstMatch; XCTAssertTrue(box.exists && box.isHittable); XCTAssertTrue(button("Save").isHittable, "Save is hidden by the keyboard")
        box.typeText(" ok"); button("Save").tap(); XCTAssertTrue(sees("start 0800 ok"), "the edited note should be in the list")
    }

    func test5Reminders() {
        start("-fresh", "-demo", "one"); section("Reminders")
        let s = app.webViews.switches["Shift reminders"].firstMatch; XCTAssertTrue(s.waitForExistence(timeout: 10))
        for _ in 0..<6 where !s.isHittable { app.swipeUp() }
        s.tap()
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Allow"]; if allow.waitForExistence(timeout: 10) { allow.tap() }
        XCTAssertTrue(sees("Remind me before each shift")); shot("reminders")
    }

    /// The Notes tab: finding a note, writing one, and putting a picture on it from the phone's photos
    func test8NotesAndPictures() {
        start("-fresh", "-demo", "one", "-withpictures"); shot("notes-calendar"); tab("Notes"); XCTAssertTrue(sees("Swap with Sam")); XCTAssertTrue(sees("Dinner with Jordan")); shot("notes-cards")
        app.webViews.switches["Timeline"].firstMatch.tap(); sleep(1); shot("notes-timeline"); app.webViews.switches["Cards"].firstMatch.tap(); sleep(1)
        button("Swap with Sam").tap(); XCTAssertTrue(button("Remove picture 2").waitForExistence(timeout: 10)); sleep(1); shot("notes-edit")
        button("Open picture 1").tap(); sleep(3); shot("notes-picture")
        XCTAssertTrue(app.images["Picture 1"].exists, "the picture should be on screen"); app.swipeLeft(); sleep(1); XCTAssertTrue(app.staticTexts["2 of 2"].waitForExistence(timeout: 8)); app.buttons["Close picture"].tap(); sleep(1)
        tap("Cancel"); sleep(1); button("Dinner with Jordan").tap(); tap("Add pictures"); sleep(5); shot("notes-picker")
        let photo = app.scrollViews.images.matching(NSPredicate(format: "label CONTAINS[c] 'photo'")).firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 40), "no photos to pick from")
        photo.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); sleep(2)   // the picker is Apple's own screen, where only a tap by position works
        shot("notes-picker-chosen")
        let add = app.buttons.matching(NSPredicate(format: "label IN {'Add', 'Done'}")).allElementsBoundByIndex.last { $0.frame.minY < 200 }
        (add?.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)) ?? app.coordinate(withNormalizedOffset: CGVector(dx: 0.905, dy: 0.155))).tap()
        XCTAssertTrue(button("Remove picture 1").waitForExistence(timeout: 30), "the picture should be on the note"); sleep(1); shot("notes-picked"); button("Save").tap(); sleep(1)
        app.terminate(); app.launchArguments = []; app.launch(); sleep(3); tab("Notes"); XCTAssertTrue(button("Dinner with Jordan, picture").waitForExistence(timeout: 10), "the picture should still be there after a restart"); shot("notes-restart")
    }

    /// First Light to begin with, Simple when asked for, and it stays that way
    func test7SwitchingBetweenTheTwoLooks() {
        start("-fresh", "-demo", "one"); shot("first-light"); section("Appearance")
        let s = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS %@", "Simple")).firstMatch; XCTAssertTrue(s.waitForExistence(timeout: 10))
        for _ in 0..<8 where !s.isHittable { app.swipeUp() }
        sleep(2); s.tap(); sleep(1); XCTAssertEqual(s.value as? String, "1", "Simple should be picked once it’s tapped"); shot("look-picker"); tab("Calendar"); shot("simple")
        app.terminate(); app.launchArguments = []; app.launch(); sleep(3); shot("simple-restart"); section("Appearance")
        XCTAssertTrue(s.waitForExistence(timeout: 10)); XCTAssertEqual(s.value as? String, "1", "Simple should still be picked after a restart")
    }

    /// On duty: picked with its figure, and still there after a restart
    func test12OnDuty() {
        start("-fresh", "-demo", "one", "-withplus"); section("Appearance")
        let d = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS %@", "On Duty")).firstMatch; XCTAssertTrue(d.waitForExistence(timeout: 10)); d.tap(); sleep(1); XCTAssertEqual(d.value as? String, "1", "On duty should be picked once it’s tapped"); shot("duty-picker")
        let f = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS %@", "The Firefighter")).firstMatch; XCTAssertTrue(f.waitForExistence(timeout: 10))
        for _ in 0..<18 where !(f.isHittable && f.frame.maxY < app.frame.maxY - 130) { app.swipeUp(velocity: .slow) }
        sleep(1); f.tap(); sleep(1); XCTAssertEqual(f.value as? String, "1", "the firefighter should be picked"); shot("duty-customise"); tab("Calendar"); shot("duty-calendar")
        app.terminate(); app.launchArguments = ["-withplus"]; app.launch(); sleep(3); shot("duty-restart"); section("Appearance"); XCTAssertTrue(d.waitForExistence(timeout: 10)); XCTAssertEqual(d.value as? String, "1", "On duty should still be picked after a restart")
    }

    /// Your own colour: Apple's colour panel has to stay open while its sliders move
    func test9TheColourPanelStaysOpen() {
        start("-fresh", "-demo", "one", "-withplus", "-hash", "look/colours")
        let own = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Your own accent colour")).firstMatch; XCTAssertTrue(own.waitForExistence(timeout: 12))
        for _ in 0..<18 where !(own.isHittable && own.frame.maxY < app.frame.maxY - 130) { app.swipeUp(velocity: .slow) }
        sleep(3); let sliders = app.buttons["Sliders"].firstMatch
        // A freshly started simulator can fail to bring up Apple’s panel the first time; another tap has to work
        for n in 1...3 where !sliders.exists { own.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); if sliders.waitForExistence(timeout: 15) { print("SAW the panel after tap", n) } }
        XCTAssertTrue(sliders.exists, "the colour panel didn’t open"); sliders.tap(); sleep(1); shot("colour-panel")
        for n in [0.2, 0.8, 0.45] { let s = app.sliders["Red"].firstMatch; XCTAssertTrue(s.waitForExistence(timeout: 5), "the colour panel closed itself"); s.adjust(toNormalizedSliderPosition: n); sleep(1) }
        XCTAssertTrue(app.buttons["Sliders"].exists, "the colour panel should stay open while a slider moves"); shot("colour-panel-after")
    }

    /// Tapping a day opens its note and nothing else
    func test11TappingADay() {
        start("-fresh", "-demo", "one"); let day = button(": Night 2100-0700"); XCTAssertTrue(day.waitForExistence(timeout: 12)); let when = String(day.label.prefix { $0 != ":" })
        day.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        let box = app.webViews.textViews["Note"].firstMatch; XCTAssertTrue(box.waitForExistence(timeout: 8), "a tap should open the day’s note"); XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 12), "the keyboard should be up, ready to type"); sleep(1); shot("tap-note")
        XCTAssertFalse(button("As rostered").exists, "the shifts belong to the hold menu"); box.typeText("Bring the spare keys"); button("Save").tap(); sleep(1)
        XCTAssertTrue(app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@ AND label CONTAINS 'has a note'", when)).firstMatch.waitForExistence(timeout: 8), "the day should show it has a note")
    }

    /// Holding a day opens a menu of every shift, leave first; what's picked there lands on the day
    func test10HoldingADay() {
        start("-fresh", "-demo", "one"); let day = button(": Night 2100-0700"); XCTAssertTrue(day.waitForExistence(timeout: 12)); let when = String(day.label.prefix { $0 != ":" })
        day.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 1.0)
        let list = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ AND elementType != %d", "Annual Leave", XCUIElement.ElementType.staticText.rawValue)), leave = list.firstMatch
        XCTAssertTrue(leave.waitForExistence(timeout: 8), "holding a day should open the menu"); sleep(2); XCTAssertTrue(leave.exists, "the lift that ends the hold shouldn’t close the menu"); shot("hold"); leave.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertTrue(button("\(when): Annual Leave").waitForExistence(timeout: 8), "the leave should be on that day"); sleep(1); shot("hold-after")
    }

    /// The emblem draws itself the first time Vigilia opens, then stays away
    func test13TheOpening() {
        app.launchArguments = ["-fresh", "-demo", "one", "-withfilm"]; app.launch(); XCTAssertTrue(button("Skip").waitForExistence(timeout: 40), "the opening should play the first time"); shot("opening")
        XCTAssertTrue(button("Skip").waitForNonExistence(timeout: 12), "the opening should end by itself"); sleep(1); shot("opening-after")
        app.terminate(); app.launchArguments = []; app.launch(); XCTAssertTrue(button("Picture").waitForExistence(timeout: 40)); XCTAssertFalse(button("Skip").exists, "once is enough")
        section("About"); let tv = app.webViews.buttons["Television"].firstMatch; for _ in 0..<6 where !tv.isHittable { app.swipeUp() }
        for _ in 1...3 { tv.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        XCTAssertTrue(button("Skip").waitForExistence(timeout: 6), "three taps on the television should play it again"); button("Skip").tap(); XCTAssertTrue(button("Skip").waitForNonExistence(timeout: 6))
    }

    /// A theme's link opens it for a look first. Without Vigilia Plus, a Plus look can be tried on and goes again
    func test14AThemeFromALink() {
        start("-fresh", "-demo", "one"); app.open(URL(string: "vigilia-theme://add#eyJ2IjogMSwgIm4iOiAiSGFyYm91ciIsICJoIjogImxpZ2h0aG91c2UiLCAiYyI6IFtbNywgIiNiMDJhNGMiXV19")!)   // this closes Vigilia first, so it also tries a link that starts it
        XCTAssertTrue(sees("Harbour", 30), "the theme should open"); sleep(1); shot("theme-in"); tap("Try it"); sleep(2); shot("theme-try")
        let l = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS %@", "Lighthouse")).firstMatch; XCTAssertTrue(l.waitForExistence(timeout: 12)); XCTAssertEqual(l.value as? String, "1", "the theme should be tried on, on the Customise screen")
        tab("Calendar"); section("Appearance"); XCTAssertTrue(l.waitForExistence(timeout: 12)); XCTAssertNotEqual(l.value as? String, "1", "a Plus look goes again without Vigilia Plus")
    }

    /// One roster with a look of its own: Vigilia changes as you switch, and your own look comes back
    func test15ALookForOneRoster() {
        start("-fresh", "-demo", "two", "-withplus", "-hash", "look")
        let j = app.webViews.switches["Jordan"].firstMatch; XCTAssertTrue(j.waitForExistence(timeout: 12)); for _ in 0..<6 where !j.isHittable { app.swipeUp(velocity: .slow) }
        j.tap(); sleep(1); let own = app.webViews.switches["Its own look"].firstMatch; XCTAssertTrue(own.waitForExistence(timeout: 8)); own.tap(); sleep(1); shot("own-look")
        let c = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS %@", "Cosmos")).firstMatch; XCTAssertTrue(c.waitForExistence(timeout: 8)); for _ in 0..<12 where !(c.isHittable && c.frame.maxY < app.frame.maxY - 130) { app.swipeUp(velocity: .slow) }
        c.tap(); sleep(1); XCTAssertEqual(c.value as? String, "1"); tab("Calendar"); shot("own-mine")
        let who = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == 'Whose roster'")).firstMatch; XCTAssertTrue(who.waitForExistence(timeout: 8)); who.tap()
        let jordan = app.buttons["Jordan"].firstMatch; XCTAssertTrue(jordan.waitForExistence(timeout: 8)); jordan.tap(); sleep(2); shot("own-theirs-tapped")
        app.terminate(); app.launchArguments = ["-withplus"]; app.launch(); XCTAssertTrue(button("Picture").waitForExistence(timeout: 40)); sleep(2); section("Appearance")
        XCTAssertTrue(c.waitForExistence(timeout: 12)); XCTAssertEqual(c.value as? String, "1", "their look should still be there after a restart"); shot("own-restart")
    }

    /// A look saved under Themes is still there after a restart
    func test19ShiftColours() {
        start("-fresh", "-demo", "one", "-hash", "look/colours"); let night = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS 'Night'")).firstMatch; XCTAssertTrue(night.waitForExistence(timeout: 12)); night.tap(); sleep(1)
        let pastel = app.webViews.switches["Pastel"].firstMatch; XCTAssertTrue(pastel.waitForExistence(timeout: 8)); for _ in 0..<8 where !(pastel.isHittable && pastel.frame.maxY < app.frame.maxY - 260) { app.swipeUp(velocity: .slow) }
        pastel.tap(); sleep(1); let rose = app.webViews.switches["Blush"].firstMatch; XCTAssertTrue(rose.waitForExistence(timeout: 8)); rose.tap(); sleep(1); XCTAssertEqual(rose.value as? String, "1"); shot("shift-colours")
        app.terminate(); app.launchArguments = ["-hash", "look/colours"]; app.launch(); XCTAssertTrue(night.waitForExistence(timeout: 40)); night.tap(); sleep(1)
        XCTAssertTrue(rose.waitForExistence(timeout: 8)); XCTAssertEqual(rose.value as? String, "1", "a shift’s colour should still be there after a restart"); tab("Calendar"); shot("shift-colours-calendar")
    }
    func test16ASavedThemeIsKept() {
        start("-fresh", "-demo", "one", "-hash", "look/themes"); tap("Save this look"); let n = app.webViews.textFields["Name"].firstMatch; XCTAssertTrue(n.waitForExistence(timeout: 10)); tap("Save"); sleep(1)
        XCTAssertTrue(button("First Light theme").waitForExistence(timeout: 8)); app.terminate(); app.launchArguments = ["-hash", "look/themes"]; app.launch(); XCTAssertTrue(button("First Light theme").waitForExistence(timeout: 40), "a saved theme should still be there after a restart"); shot("themes-restart")
    }

    /// Shifts go into Apple's Calendar app, and come out again
    func test17AppleCalendar() {
        start("-fresh", "-demo", "one", "-withplus"); section("Apple Calendar")
        let s = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS %@", "Apple Calendar")).firstMatch; XCTAssertTrue(s.waitForExistence(timeout: 10)); s.tap()
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons.matching(NSPredicate(format: "label BEGINSWITH 'Allow'")).firstMatch; if allow.waitForExistence(timeout: 6) { allow.tap() }
        XCTAssertTrue(sees("Share it with someone", 15), "it should switch on"); sleep(4); shot("apple-calendar-on")
        let cal = XCUIApplication(bundleIdentifier: "com.apple.mobilecal"); cal.launch(); sleep(3); for t in ["Continue", "Allow While Using App", "Not Now"] { let b = cal.buttons[t].firstMatch; if b.exists { b.tap(); sleep(2) } }; sleep(2); shot("apple-calendar-app")
        app.activate(); sleep(2); s.tap(); tap("Turn off and remove"); sleep(1); XCTAssertFalse(sees("Share it with someone", 2), "it should switch off")
    }

    /// Hours are off to begin with. Once on, they show on the calendar
    func test18HoursWorked() {
        start("-fresh", "-demo", "one"); XCTAssertFalse(sees("Hours worked", 2)); section("Calendar and notes")
        let s = app.webViews.switches.matching(NSPredicate(format: "label CONTAINS %@", "Show hours")).firstMatch; XCTAssertTrue(s.waitForExistence(timeout: 10)); s.tap(); sleep(1); tab("Calendar")
        let p = app.webViews.switches["Pay period"].firstMatch; XCTAssertTrue(p.waitForExistence(timeout: 10)); for _ in 0..<8 where !(p.isHittable && p.frame.maxY < app.frame.maxY - 140) { app.swipeUp(velocity: .slow) }
        p.tap(); sleep(1); XCTAssertTrue(sees("This pay period")); shot("hours")
    }

    /// A backup from the older web version: free to import, and it asks whose phone this is
    func test6ImportingFromTheWebVersion() {
        let file = ##"{"app":"shift-roster","version":1,"exported":"2026-12-28T00:00:00Z","data":{"v":1,"people":[{"id":"j","name":"Jordan"},{"id":"a","name":"Alex"}],"types":[{"id":"n","name":"Night","label":"N","color":"#6b42b8","start":"21:00","off":false,"len":10,"rules":[]},{"id":"l","name":"Annual Leave","label":"AL","color":"#1f8a52","start":"","off":false,"len":null,"rules":[]}],"patterns":{"a":[{"id":"p","start":"2026-12-01","slots":["n"]}],"j":[{"id":"q","start":"2026-12-01","slots":["off"]}]},"overrides":{},"notes":{},"settings":{"weekStart":1}}}"##
        // Not start(): the import covers the page, so its buttons can be out of reach by the time the test looks
        app.launchArguments = ["-fresh", "-js", "window.Vigilia.file(JSON.stringify(\(file)))"]; app.launch()
        XCTAssertTrue(sees("Which one is you?", 60)); XCTAssertFalse(button("Unlock").exists, "importing should be free"); sleep(1)
        app.webViews.switches["Alex"].firstMatch.tap(); sleep(1); shot("web-import"); app.webViews.buttons["Import"].firstMatch.tap()
        XCTAssertTrue(sees("Roster imported")); XCTAssertTrue(sees(": Night 2100-0700"), "the calendar should be Alex’s"); sleep(1); shot("web-imported")
        app.terminate(); app.launchArguments = []; app.launch(); sleep(3); section("Rosters and shifts"); XCTAssertTrue(sees("Alex"), "should still be there after a restart"); XCTAssertTrue(sees("Annual Leave"))
    }
}
