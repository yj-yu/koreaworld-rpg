import UIKit
import WebKit

extension GameViewController: WKUIDelegate {
    private func dialog(_ message: String, frame: WKFrameInfo) -> UIAlertController? {
        guard frame.isMainFrame, GameSite.isGame(web.url),
              presentedViewController == nil, view.window != nil else { return nil }
        return UIAlertController(title: "KO-OP", message: message, preferredStyle: .alert)
    }

    private func show(_ panel: UIAlertController) {
        present(panel, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard let panel = dialog(message, frame: frame) else { return completionHandler() }
        panel.addAction(UIAlertAction(title: NSLocalizedString("ok", comment: ""), style: .default) { _ in
            completionHandler()
        })
        show(panel)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard let panel = dialog(message, frame: frame) else { return completionHandler(false) }
        panel.addAction(UIAlertAction(title: NSLocalizedString("cancel", comment: ""), style: .cancel) { _ in
            completionHandler(false)
        })
        panel.addAction(UIAlertAction(title: NSLocalizedString("ok", comment: ""), style: .default) { _ in
            completionHandler(true)
        })
        show(panel)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
                 defaultText: String?, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (String?) -> Void) {
        guard let panel = dialog(prompt, frame: frame) else { return completionHandler(nil) }
        panel.addTextField { $0.text = defaultText }
        panel.addAction(UIAlertAction(title: NSLocalizedString("cancel", comment: ""), style: .cancel) { _ in
            completionHandler(nil)
        })
        panel.addAction(UIAlertAction(title: NSLocalizedString("ok", comment: ""), style: .default) { [weak panel] _ in
            completionHandler(panel?.textFields?.first?.text)
        })
        show(panel)
    }
}

extension GameViewController: WKDownloadDelegate {
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        guard GameSite.isGame(web.url), presentedViewController == nil, exports.isEmpty else {
            return completionHandler(nil)
        }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: false)
            let file = folder.appendingPathComponent(GameSite.fileName(suggestedFilename))
            exports[ObjectIdentifier(download)] = file
            completionHandler(file)
        } catch {
            completionHandler(nil)
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = exports.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let folder = file.deletingLastPathComponent()
        guard presentedViewController == nil, view.window != nil else {
            try? FileManager.default.removeItem(at: folder)
            return
        }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        share.popoverPresentationController?.sourceView = view
        share.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        share.completionWithItemsHandler = { [weak self] _, _, _, _ in
            try? FileManager.default.removeItem(at: folder)
            DispatchQueue.main.async { self?.showRecovery() }
        }
        present(share, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        guard let file = exports.removeValue(forKey: ObjectIdentifier(download)) else { return }
        try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
        guard presentedViewController == nil, view.window != nil else { return }
        let panel = UIAlertController(title: "KO-OP", message: NSLocalizedString("file", comment: ""), preferredStyle: .alert)
        panel.addAction(UIAlertAction(title: NSLocalizedString("ok", comment: ""), style: .default))
        present(panel, animated: true)
    }
}
