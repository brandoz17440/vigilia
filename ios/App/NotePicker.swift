import PhotosUI
import SwiftUI   // without it, Xcode 26 can lose sight of the picker (developer.apple.com/forums/thread/804256)
import UIKit

/// Apple's own photo picker, for the pictures on a note. The app sees only the photos chosen, so it needs no access to the library.
@MainActor
final class NotePicker: NSObject, PHPickerViewControllerDelegate {
    let screen: PHPickerViewController
    private let done: ([String], Int) -> Void

    init(_ most: Int, _ done: @escaping ([String], Int) -> Void) {
        var c = PHPickerConfiguration()
        c.filter = .images
        c.selectionLimit = max(1, min(4, most))
        c.preferredAssetRepresentationMode = .compatible
        screen = PHPickerViewController(configuration: c)
        self.done = done
        super.init()
        screen.delegate = self
    }
    func picker(_ p: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        p.dismiss(animated: true)
        Task {
            var ids: [String] = [], failed = 0
            for r in results {   // one at a time: full-size photos take a lot of memory
                if let id = await Self.keep(r.itemProvider) { ids.append(id) } else { failed += 1 }
            }
            done(ids, failed)
        }
    }
    private static func keep(_ item: NSItemProvider) async -> String? {
        guard item.canLoadObject(ofClass: UIImage.self) else { return nil }
        return await withCheckedContinuation { c in
            item.loadObject(ofClass: UIImage.self) { o, _ in autoreleasepool { c.resume(returning: (o as? UIImage).flatMap(NotePictures.save)) } }
        }
    }
}
