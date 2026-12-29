import SwiftUI
import WebKit
import HealthKit

@main struct Fuelbook: App {
    var body: some Scene { WindowGroup { Diary() } }
}

struct Diary: UIViewRepresentable {
    func makeCoordinator() -> Connector { Connector() }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(context.coordinator, name: "nutrition")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web")!
        view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

final class Connector: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private let store = HKHealthStore()
    private let types = [HKQuantityTypeIdentifier.dietaryEnergyConsumed, .dietaryProtein,
                         .dietaryCarbohydrates, .dietaryFatTotal, .dietaryFiber].map { HKQuantityType($0) }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard let host = webView.window?.rootViewController else { completionHandler(false); return }
        let alert = UIAlertController(title: message, message: nil, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "Delete", style: .destructive) { _ in completionHandler(true) })
        host.present(alert, animated: true)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let view = message.webView, view.url?.isFileURL == true else { return }
        func reply(_ code: String) {
            DispatchQueue.main.async { view.evaluateJavaScript("window.healthResult('\(code)')", completionHandler: nil) }
        }
        guard HKHealthStore.isHealthDataAvailable() else { reply("missing"); return }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        formatter.dateFormat = "yyyy-MM-dd"
        guard let body = message.body as? [String: Any], let day = body["day"] as? String,
              let date = formatter.date(from: day), formatter.string(from: date) == day, date <= Date(),
              let values = body["amounts"] as? [Double], values.count == 5,
              values.allSatisfy({ (0...100000).contains($0) }), values[4] <= values[2]
        else { reply("error"); return }
        store.requestAuthorization(toShare: Set<HKSampleType>(types), read: []) { [self] success, _ in
            guard success, types.allSatisfy({ store.authorizationStatus(for: $0) == .sharingAuthorized })
            else { reply("denied"); return }
            let version = Int64(Date().timeIntervalSince1970 * 1000)
            let time = min(Date(), date.addingTimeInterval(43200))
            let samples = types.enumerated().map { i, type in
                HKQuantitySample(type: type, quantity: HKQuantity(unit: i == 0 ? .kilocalorie() : .gram(),
                    doubleValue: values[i]), start: time, end: time, metadata: [
                        HKMetadataKeySyncIdentifier: "fuelbook.\(day).\(type.identifier)",
                        HKMetadataKeySyncVersion: NSNumber(value: version),
                        HKMetadataKeyWasUserEntered: true
                    ])
            }
            store.save(samples) { ok, _ in reply(ok ? "ok" : "error") }
        }
    }
}
