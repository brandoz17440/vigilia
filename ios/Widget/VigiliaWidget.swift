import SwiftUI
import WidgetKit

struct Schedule: TimelineProvider {
    func placeholder(in context: Context) -> Moment { Moment(date: .now, roster: .example) }
    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) {
        let r = Roster.load()
        completion(Moment(date: .now, roster: context.isPreview && r?.who.isEmpty != false ? .example : r))
    }
    /// Redraws at each midnight, when the sky changes, and whenever a shift starts or ends. Three days at a time.
    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) {
        let r = Roster.load(), now = Date.now, cal = Roster.calendar, midnight = cal.startOfDay(for: now)
        var times: Set<Date> = [now]
        let horizon = cal.date(byAdding: .day, value: 3, to: now) ?? now
        for n in 0...3 {
            guard let d = cal.date(byAdding: .day, value: n, to: midnight) else { continue }
            for t in [d] + SkyArt.changes(on: d) where t > now && t < horizon { times.insert(t) }
        }
        if let r {
            for s in [r.current(at: now)].compactMap({ $0 }) + r.upcoming(after: now, limit: 8) {
                for t in [s.start, s.end].compactMap({ $0 }) where t > now && t < horizon { times.insert(t) }
            }
        }
        completion(Timeline(entries: times.sorted().map { Moment(date: $0, roster: r) }, policy: .atEnd))
    }
}

struct RosterWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Roster", provider: Schedule()) { Entry(entry: $0) }
            .configurationDisplayName("Your roster")
            .description("Today’s shift, the week ahead, or the whole month.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
    private struct Entry: View {
        @Environment(\.widgetFamily) private var family
        let entry: Moment
        var body: some View { RosterView(entry: entry, family: family).containerBackground(for: .widget) { Backdrop(entry: entry, family: family) } }
    }
}

@main
struct VigiliaWidgets: WidgetBundle { var body: some Widget { RosterWidget() } }
