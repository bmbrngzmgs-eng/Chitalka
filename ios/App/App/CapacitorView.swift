import SwiftUI
import WebKit
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        ReaderBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// Читалка рисует своё выделение текста, поэтому системное выделение и лупа
// в WKWebView выключены. Включаются только на время ввода в поле:
// страница сообщает об этом через window.webkit.messageHandlers.textInput.
final class ReaderBridgeViewController: CAPBridgeViewController, WKScriptMessageHandler {
    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        config.preferences.isTextInteractionEnabled = false
        return config
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.allowsLinkPreview = false
        webView?.configuration.userContentController.add(self, name: "textInput")
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "textInput", let on = message.body as? Bool else { return }
        webView?.configuration.preferences.isTextInteractionEnabled = on
    }
}
