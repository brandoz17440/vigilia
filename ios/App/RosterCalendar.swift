import EventKit
import UIKit

/// A calendar called Vigilia in Apple's Calendar app, kept the same as the roster.
/// iOS only lets an app look after a calendar of its own if it has full access. This reads and changes that one calendar, and only the entries Vigilia put in it.
enum RosterCalendar {
    enum Answer: String { case ok, denied, gone, fail }
    static let title = "Vigilia", mark = "From Vigilia"
    private static let kept = "rosterCalendar"
    private static let store = EKEventStore()
    private static let queue = DispatchQueue(label: "roster-calendar", qos: .utility)

    /// A shift with a start and a length, or something that takes up whole days
    struct Entry: Equatable {
        var name: String, start: Date, end: Date, allDay = false, free = false
        init(name: String, start: Date, end: Date, allDay: Bool = false, free: Bool = false) { self.name = name; self.start = start; self.end = end; self.allDay = allDay; self.free = free }
        init?(_ o: [String: Any]) {
            guard let n = o["n"] as? String, let d = (o["d"] as? String).flatMap(RosterCalendar.day) else { return nil }
            name = String(n.prefix(120)); free = o["free"] as? Bool ?? false
            let c = Roster.calendar
            if let s = o["s"] as? String, let m = o["m"] as? Int, m > 0, m <= 1440 {
                let p = s.split(separator: ":").compactMap { Int($0) }
                // Uses the clock on the wall, as the calendar in Vigilia does, even on a night the clocks change
                guard p.count == 2, let from = RosterCalendar.clock(p[0] * 60 + p[1], on: d), let to = RosterCalendar.clock(p[0] * 60 + p[1] + m, on: d), to > from else { return nil }
                start = from; end = to
            } else {
                guard let e = (o["e"] as? String).flatMap(RosterCalendar.day), e >= d else { return nil }
                start = c.startOfDay(for: d); end = c.startOfDay(for: e); allDay = true
            }
        }
        /// Two entries are the same if a person looking at the calendar couldn't tell them apart. Some accounts don't keep whether an entry counts as busy, so that isn't compared
        var key: String {
            let c = Roster.calendar, a = allDay ? c.startOfDay(for: start) : start, b = allDay ? c.startOfDay(for: end) : end
            return "\(name)|\(Int(a.timeIntervalSince1970))|\(Int(b.timeIntervalSince1970))|\(allDay)"
        }
    }
    static func day(_ s: String) -> Date? {
        let p = s.split(separator: "-").compactMap { Int($0) }
        return p.count == 3 ? Roster.calendar.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) : nil
    }
    private static func clock(_ minutes: Int, on day: Date) -> Date? {
        let c = Roster.calendar
        return c.date(byAdding: .day, value: minutes / 1440, to: day).flatMap { c.date(bySettingHour: minutes % 1440 / 60, minute: minutes % 60, second: 0, of: $0) }
    }

    static func turnOn(_ done: @escaping (Answer) -> Void) {
        store.requestFullAccessToEvents { ok, _ in
            queue.async {
                let a: Answer = !ok ? .denied : (find() ?? make()) == nil ? .fail : .ok
                DispatchQueue.main.async { done(a) }
            }
        }
    }
    static func update(_ list: [Entry], _ done: @escaping (Answer) -> Void) {
        queue.async { let a = match(list); DispatchQueue.main.async { done(a) } }
    }
    /// Takes out what Vigilia added, and the calendar with it if there's nothing else there
    static func turnOff(_ done: (() -> Void)? = nil) {
        queue.async {
            if EKEventStore.authorizationStatus(for: .event) == .fullAccess, let cal = find() {
                let c = Roster.calendar, now = Date(), all = events(cal, c.date(byAdding: .day, value: -700, to: now)!, c.date(byAdding: .day, value: 700, to: now)!)
                if all.allSatisfy({ $0.notes == mark }) { try? store.removeCalendar(cal, commit: true) }
                else { for e in all where e.notes == mark { try? store.remove(e, span: .thisEvent, commit: false) }; try? store.commit() }
            }
            UserDefaults.standard.removeObject(forKey: kept)
            if let done { DispatchQueue.main.async(execute: done) }
        }
    }

    private static func events(_ cal: EKCalendar, _ from: Date, _ to: Date) -> [EKEvent] { store.events(matching: store.predicateForEvents(withStart: from, end: to, calendars: [cal])) }
    private static func find() -> EKCalendar? {
        guard let id = UserDefaults.standard.string(forKey: kept) else { return nil }
        if let c = store.calendar(withIdentifier: id) { return c }
        // iCloud can give a calendar a new identifier. It's still ours if it has our name and our entries
        let now = Date(), c = store.calendars(for: .event).first { $0.title == title && $0.allowsContentModifications && events($0, now.addingTimeInterval(-60 * 86_400), now.addingTimeInterval(200 * 86_400)).contains { $0.notes == mark } }
        if let c { UserDefaults.standard.set(c.calendarIdentifier, forKey: kept) }
        return c
    }
    /// Beside the person's own calendars if that account allows it, and otherwise wherever iOS will have it
    private static func make() -> EKCalendar? {
        let usual = store.defaultCalendarForNewEvents?.source, cloud = store.sources.first { $0.sourceType == .calDAV && $0.title == "iCloud" }, local = store.sources.first { $0.sourceType == .local }
        var tried = Set<String>()
        for s in [cloud, usual, local].compactMap({ $0 }) + store.sources where tried.insert(s.sourceIdentifier).inserted {
            let c = EKCalendar(for: .event, eventStore: store); c.title = title; c.source = s; c.cgColor = UIColor(red: 0.18, green: 0.44, blue: 0.69, alpha: 1).cgColor
            if (try? store.saveCalendar(c, commit: true)) != nil { UserDefaults.standard.set(c.calendarIdentifier, forKey: kept); return c }
        }
        return nil
    }
    private static func match(_ list: [Entry]) -> Answer {
        guard EKEventStore.authorizationStatus(for: .event) == .fullAccess else { return .denied }
        store.refreshSourcesIfNecessary()
        guard let cal = find() else { return .gone }
        let c = Roster.calendar, today = c.startOfDay(for: Date()), far = c.date(byAdding: .day, value: 420, to: today)!
        // Shifts that started before today are history and stay as they were. Leave that's still running is looked at again
        let there = events(cal, c.date(byAdding: .day, value: -1, to: today)!, far).filter { $0.notes == mark && ($0.isAllDay ? $0.endDate >= today : $0.startDate >= today) }
        var wanted = Dictionary(list.map { ($0.key, $0) }) { a, _ in a }
        do {
            for e in there {
                let k = Entry(name: e.title ?? "", start: e.startDate, end: e.endDate, allDay: e.isAllDay).key
                if wanted.removeValue(forKey: k) == nil { try store.remove(e, span: .thisEvent, commit: false) }
            }
            for w in wanted.values {
                let e = EKEvent(eventStore: store); e.calendar = cal; e.title = w.name; e.notes = mark; e.isAllDay = w.allDay; e.startDate = w.start; e.endDate = w.end
                if w.free { e.availability = .free }
                try store.save(e, span: .thisEvent, commit: false)
            }
            try store.commit(); return .ok
        } catch { store.reset(); return .fail }
    }
    #if DEBUG
    /// For the tests: what's in the calendar now
    static func contents() -> [EKEvent] { queue.sync { find().map { events($0, Date().addingTimeInterval(-90 * 86_400), Date().addingTimeInterval(450 * 86_400)) } ?? [] } }
    static func forTests(_ work: (EKEventStore, EKCalendar?) -> Void) { queue.sync { work(store, find()) } }
    #endif
}
