import EventKit
import StoreKitTest
import XCTest
@testable import Vigilia

/// The purchase, against Apple's own test store.
@MainActor
final class ShopTests: XCTestCase {
    private var store: SKTestSession!
    override func setUp() async throws {
        store = try SKTestSession(configurationFileNamed: "Vigilia")
        store.resetToDefaultState(); store.disableDialogs = true; store.clearTransactions()
        Shop.shared.start(); await Shop.shared.refresh()
    }
    override func tearDown() async throws { store.clearTransactions(); await Shop.shared.refresh() }
    private func wait(for plus: Bool) async -> Bool {
        for _ in 0..<60 { await Shop.shared.refresh(); if Shop.shared.plus == plus { return true }; try? await Task.sleep(for: .milliseconds(250)) }
        return false
    }

    func testPriceComesFromTheStore() async { let p = await Shop.shared.price(); XCTAssertTrue(p.contains("0.99"), "price was “\(p)”") }

    func testBuyingUnlocksAndIsRemembered() async throws {
        XCTAssertFalse(Shop.shared.plus)
        let r = await Shop.shared.buy()
        XCTAssertEqual(r, "ok"); XCTAssertTrue(Shop.shared.plus)
        XCTAssertTrue(UserDefaults.standard.bool(forKey: "plus"), "should still be unlocked offline next launch")
        XCTAssertEqual(store.allTransactions().count, 1)
    }
    func testRefundLocksAgain() async throws {
        _ = await Shop.shared.buy()
        let t = try XCTUnwrap(store.allTransactions().first)
        try store.refundTransaction(identifier: t.identifier)
        let locked = await wait(for: false)
        XCTAssertTrue(locked); XCTAssertFalse(UserDefaults.standard.bool(forKey: "plus"))
    }
    func testFailedPurchaseStaysLocked() async throws {
        try await store.setSimulatedError(.generic(.networkError(URLError(.notConnectedToInternet))), forAPI: .purchase)
        let r = await Shop.shared.buy()
        XCTAssertEqual(r, "error"); XCTAssertFalse(Shop.shared.plus)
        try await store.setSimulatedError(nil, forAPI: .purchase)
    }
    func testAskToBuyWaitsThenUnlocks() async throws {
        store.askToBuyEnabled = true
        let r = await Shop.shared.buy()
        XCTAssertEqual(r, "pending"); XCTAssertFalse(Shop.shared.plus)
        let t = try XCTUnwrap(store.allTransactions().first)
        try store.approveAskToBuyTransaction(identifier: t.identifier)
        let unlocked = await wait(for: true); XCTAssertTrue(unlocked)
        store.askToBuyEnabled = false
    }
}

/// Pictures on notes: kept small, put in backups, and cleared out only once nothing has used them for a week.
final class NotePictureTests: XCTestCase {
    override func setUp() { NotePictures.clear() }
    override func tearDown() { NotePictures.clear() }
    private func picture(_ w: CGFloat = 3000, _ h: CGFloat = 1200) -> UIImage {
        let f = UIGraphicsImageRendererFormat(); f.scale = 1
        return UIGraphicsImageRenderer(size: CGSize(width: w, height: h), format: f).image { c in UIColor.systemTeal.setFill(); c.fill(CGRect(x: 0, y: 0, width: w, height: h)) }
    }
    private func there(_ id: String) -> Bool { FileManager.default.fileExists(atPath: NotePictures.file(id).path) }

    func testSavingMakesASmallerCopy() throws {
        let id = try XCTUnwrap(NotePictures.save(picture()))
        XCTAssertTrue(NotePictures.valid(id))
        let kept = try XCTUnwrap(UIImage(contentsOfFile: NotePictures.file(id).path))
        XCTAssertEqual(kept.size.width * kept.scale, 1600); XCTAssertEqual(kept.size.height * kept.scale, 640)
    }
    func testNamesCantReachOtherFiles() { for bad in ["../saved", "a/b", "ABCDEFGHIJ", "short", "", "aaaaaaaa.jpg"] { XCTAssertFalse(NotePictures.valid(bad), bad) } }

    func testABackupCarriesItsPictures() throws {
        let a = try XCTUnwrap(NotePictures.save(picture(400, 300))), b = try XCTUnwrap(NotePictures.save(picture(300, 400)))
        let json = #"{"app":"vigilia","kind":"backup","version":1,"data":{"notes":{"2027-01-01":"Café “swap”"},"pics":{"2027-01-01":["\#(a)","\#(b)"]},"types":[{"len":null}]}}"#
        let file = NotePictures.pack(json, [a, b, "../saved", "missingmissing"])
        NotePictures.clear(); XCTAssertFalse(there(a))
        let text = try XCTUnwrap(NotePictures.unpack(file))
        XCTAssertTrue(there(a)); XCTAssertTrue(there(b)); XCTAssertFalse(text.contains("pictures"))
        let was = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? NSDictionary, now = try JSONSerialization.jsonObject(with: Data(text.utf8)) as? NSDictionary
        XCTAssertEqual(was, now, "everything else in the backup should come back unchanged")
    }
    func testABackupWithoutPicturesIsUntouched() {
        let json = #"{"app":"vigilia","data":{}}"#
        XCTAssertEqual(String(data: NotePictures.pack(json, []), encoding: .utf8), json); XCTAssertEqual(NotePictures.unpack(Data(json.utf8)), json)
    }
    func testOnlyOldUnusedPicturesAreCleared() throws {
        let used = try XCTUnwrap(NotePictures.save(picture(50, 50))), spare = try XCTUnwrap(NotePictures.save(picture(50, 50)))
        NotePictures.keep([used]); XCTAssertTrue(there(spare), "Undo may still need it")
        NotePictures.keep([used], now: .now.addingTimeInterval(8 * 86_400)); XCTAssertTrue(there(used)); XCTAssertFalse(there(spare))
    }
}

/// Dates, shifts past midnight, and reminders.
final class RosterTests: XCTestCase {
    private let r = Roster(from: "2026-12-27", who: "Alex", weekStart: 1, dark: false,
        kinds: [.init(name: "Night", label: "N", color: "#6b42b8", ink: "#ffffff", start: "21:00", minutes: 600, off: false), .init(name: "Off", label: "Off", color: "", ink: "", start: "", minutes: 0, off: true), .init(name: "Day", label: "D", color: "#2563c9", ink: "#ffffff", start: "07:00", minutes: 480, off: false)],
        days: [0, 1, 2, -1, 0, 0])
    private func at(_ s: String) -> Date { let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.calendar = Calendar(identifier: .gregorian); f.dateFormat = "yyyy-MM-dd HH:mm"; return f.date(from: s)! }

    func testDays() {
        XCTAssertEqual(r.kind(on: at("2026-12-27 00:00"))?.label, "N"); XCTAssertEqual(r.kind(on: at("2026-12-28 23:59"))?.label, "Off")
        XCTAssertEqual(r.kind(on: at("2026-12-29 12:00"))?.label, "D"); XCTAssertNil(r.kind(on: at("2026-12-30 12:00"))); XCTAssertNil(r.kind(on: at("2026-12-26 12:00"))); XCTAssertNil(r.kind(on: at("2027-01-02 12:00")))
    }
    func testNightRunsPastMidnight() {
        XCTAssertNil(r.current(at: at("2026-12-27 20:59"))); XCTAssertEqual(r.current(at: at("2026-12-27 21:00"))?.kind.label, "N")
        XCTAssertEqual(r.current(at: at("2026-12-28 06:59"))?.kind.label, "N"); XCTAssertNil(r.current(at: at("2026-12-28 07:00")))
        XCTAssertEqual(r.kinds[0].times, "2100–0700"); XCTAssertEqual(r.kinds[1].times, "")
    }
    func testNextShiftAcrossNewYear() {
        XCTAssertEqual(r.upcoming(after: at("2026-12-29 07:00"), limit: 9).map { $0.start }, [at("2026-12-31 21:00"), at("2027-01-01 21:00")])
    }
    func testReminders() {
        let p = Reminders.plans(r, lead: 120, now: at("2026-12-27 08:00"))
        XCTAssertEqual(p.count, 4); XCTAssertEqual(p[0].title, "Night at 2100"); XCTAssertEqual(p[0].at.hour, 19); XCTAssertEqual(p[0].body, "Sun 27 Dec, starts in 2 hours, until 0700.")
        XCTAssertEqual(p[1].at.day, 29); XCTAssertEqual(p[1].at.hour, 5)
        // Too late for tonight's reminder: skip it, keep the rest
        XCTAssertEqual(Reminders.plans(r, lead: 120, now: at("2026-12-27 19:30")).count, 3)
        // A day ahead lands on the day before
        XCTAssertEqual(Reminders.plans(r, lead: 1440, now: at("2026-12-27 08:00")).first?.at.day, 28)
        XCTAssertEqual([30, 60, 90, 120, 720, 1440].map(Reminders.words), ["30 minutes", "1 hour", "1½ hours", "2 hours", "12 hours", "1 day"])
    }
    func testRemindersStayUnderApplesLimitAndWarnBeforeRunningOut() {
        var long = r; long.days = Array(repeating: 2, count: 400)
        let p = Reminders.plans(long, lead: 30, now: at("2026-12-27 00:00"))
        XCTAssertLessThanOrEqual(p.count, 64); XCTAssertEqual(p.last?.id, "more"); XCTAssertEqual(Set(p.map(\.id)).count, p.count)
    }
}

/// Vigilia's own calendar in Apple Calendar. Needs the calendar permission, which the workflow gives the simulator first.
final class RosterCalendarTests: XCTestCase {
    private func on() async throws { let a = await withCheckedContinuation { c in RosterCalendar.turnOn { c.resume(returning: $0) } }; XCTAssertEqual(a, .ok) }
    private func off() async { await withCheckedContinuation { c in RosterCalendar.turnOff { c.resume() } } }
    @discardableResult private func put(_ o: [[String: Any]]) async -> RosterCalendar.Answer { let l = o.compactMap(RosterCalendar.Entry.init); return await withCheckedContinuation { c in RosterCalendar.update(l) { c.resume(returning: $0) } } }
    private func key(_ n: Int) -> String { let c = Roster.calendar, d = c.dateComponents([.year, .month, .day], from: c.date(byAdding: .day, value: n, to: Date())!); return String(format: "%04d-%02d-%02d", d.year!, d.month!, d.day!) }
    override func setUp() async throws { await off() }
    override func tearDown() async throws { await off() }

    func testItKeepsUpWithTheRoster() async throws {
        try await on(); XCTAssertEqual(RosterCalendar.contents().count, 0)
        let night: [String: Any] = ["n": "Night shift", "d": key(3), "s": "21:00", "m": 600], day: [String: Any] = ["n": "Day shift", "d": key(1), "s": "07:00", "m": 480], leave: [String: Any] = ["n": "Annual Leave", "d": key(-2), "e": key(5), "free": true]
        var a = await put([night, day, leave]); XCTAssertEqual(a, .ok)
        var e = RosterCalendar.contents(); XCTAssertEqual(e.count, 3)
        let n = try XCTUnwrap(e.first { $0.title == "Night shift" }); XCTAssertEqual(Roster.calendar.component(.hour, from: n.startDate), 21); XCTAssertEqual(Roster.calendar.component(.hour, from: n.endDate), 7); XCTAssertFalse(n.isAllDay)
        XCTAssertTrue(try XCTUnwrap(e.first { $0.title == "Annual Leave" }).isAllDay)
        let ids = Set(e.compactMap(\.eventIdentifier)); a = await put([night, day, leave]); XCTAssertEqual(Set(RosterCalendar.contents().compactMap(\.eventIdentifier)), ids, "nothing changed, so nothing should be written again")
        var swapped = day; swapped["s"] = "08:00"; await put([night, swapped]); e = RosterCalendar.contents()
        XCTAssertEqual(e.map { $0.title ?? "" }.sorted(), ["Day shift", "Night shift"]); XCTAssertEqual(Roster.calendar.component(.hour, from: try XCTUnwrap(e.first { $0.title == "Day shift" }).startDate), 8)
    }
    func testItLeavesAPersonsOwnEntriesAlone() async throws {
        try await on(); await put([["n": "Day shift", "d": key(1), "s": "07:00", "m": 480]])
        RosterCalendar.forTests { store, cal in let e = EKEvent(eventStore: store); e.calendar = cal; e.title = "Dentist"; e.startDate = Date().addingTimeInterval(90_000); e.endDate = Date().addingTimeInterval(93_600); try? store.save(e, span: .thisEvent, commit: true) }
        await put([]); XCTAssertEqual(RosterCalendar.contents().map(\.title), ["Dentist"]); await off()
        RosterCalendar.forTests { store, _ in
            let kept = store.calendars(for: .event).filter { $0.title == "Vigilia" }; XCTAssertEqual(kept.count, 1, "the calendar stays while it holds something of theirs"); for c in kept { try? store.removeCalendar(c, commit: true) }
        }
    }
    func testADeletedCalendarStaysDeleted() async throws {
        try await on(); RosterCalendar.forTests { store, cal in if let cal { try? store.removeCalendar(cal, commit: true) } }
        let a = await put([["n": "Day shift", "d": key(1), "s": "07:00", "m": 480]]); XCTAssertEqual(a, .gone)
    }
    func testOddEntriesAreRefused() {
        for o: [String: Any] in [[:], ["n": "x"], ["n": "x", "d": "no"], ["n": "x", "d": "2027-01-05"], ["n": "x", "d": "2027-01-05", "e": "2027-01-04"], ["n": "x", "d": "2027-01-05", "s": "7", "m": 60]] { XCTAssertNil(RosterCalendar.Entry(o), "\(o)") }
    }
}
/// Everything the page saves has to be on the list of things the app keeps
final class SavedItemsTests: XCTestCase {
    func testLooksAndThemesAreKept() {
        let before = SavedItems.shared.items; defer { SavedItems.shared.replaceAll(before) }
        for k in ["roster", "ui", "look", "own", "themes"] { SavedItems.shared.set(k, "{\"try\":1}"); XCTAssertEqual(SavedItems.shared.items[k], "{\"try\":1}", k) }
        SavedItems.shared.set("other", "x"); XCTAssertNil(SavedItems.shared.items["other"])
    }
}
