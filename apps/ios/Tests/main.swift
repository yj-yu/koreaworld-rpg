import Foundation
import JavaScriptCore

let shipped = "https://yj-yu.github.io/koreaworld-rpg"
for path in ["", "/", "/?lang=ko", "/index.html?gl=1", "/webgpu.html?lang=en#test"] {
    precondition(GameSite.isGame(URL(string: shipped + path)))
}
for wrong in [
    "http://yj-yu.github.io/koreaworld-rpg/",
    "https://yj-yu.github.io/other/",
    "https://yj-yu.github.io/koreaworld-rpg-extra/",
    "https://yj-yu.github.io/koreaworld-rpg/project/",
    "https://yj-yu.github.io:8443/koreaworld-rpg/",
    "https://yj-yu.github.io.example.org/koreaworld-rpg/",
    "https://example.org@yj-yu.github.io/koreaworld-rpg/",
    "file:///koreaworld-rpg/index.html",
    "data:text/plain,Hello",
    "about:blank"
] {
    precondition(!GameSite.isGame(URL(string: wrong)))
}
precondition(!GameSite.isGame(nil))
precondition(GameSite.launchURL(for: nil) == GameSite.home)
precondition(GameSite.launchURL(for: "unknown") == GameSite.home)
let light = GameSite.launchURL(for: GameSite.lightAction)
precondition(GameSite.isGame(light))
precondition(light.absoluteString == shipped + "/?lite=1&gl=1")
precondition(GameSite.home.absoluteString == shipped + "/")
precondition(GameSite.isExport(URL(string: "blob:https://yj-yu.github.io/uuid")!))
precondition(!GameSite.isExport(URL(string: "blob:https://example.org/uuid")!))
precondition(!GameSite.isExport(GameSite.home))
precondition(GameSite.isExport(URL(string: "data:image/png;base64,AA==")!))
precondition(GameSite.fileName("../../seoul.png") == "seoul.png")
precondition(GameSite.fileName(".") == "KO-OP")
precondition(GameSite.fileName("..") == "KO-OP")
precondition(GameSite.fileName(".hidden") == "KO-OP")
precondition(GameSite.fileName("사진.jpg") == "사진.jpg")
precondition(GameSite.fileName("a:b.json") == "a_b.json")
print("KO-OP start, renderer switch, external links and file names passed")

// Exercise the same WebKit handoff without loading the network or a player's real save.
let page = JSContext()!
page.evaluateScript("""
    globalThis.window = globalThis;
    let clicks = 0, written;
    window.__koopGo = () => { ++clicks; };
    const sessionStorage = {
        setItem(key, data) { if (key === 'koop.resume') written = JSON.parse(data); }
    };
    """)
func runHandoff(_ run: String, _ check: String) {
    page.evaluateScript("written = undefined; window.__koopRun = () => (" + run + ");")
    page.evaluateScript(GameSite.preservePlace)
    precondition(page.exception == nil && page.evaluateScript(check).toBool(), check)
}
runHandoff("null", "clicks === 1 && written === undefined")
runHandoff("{play:false, lat:37, lon:127}", "clicks === 2 && written === undefined")
runHandoff("{play:true, lat:NaN, lon:127}", "clicks === 3 && written === undefined")
runHandoff("{play:true, lat:37.5, lon:127, fly:[66,1,2,3,4,5,6]}",
           "clicks === 4 && written.go === 1 && written.lat === 37.5 && written.lon === 127 && written.fly[0] === 66 && written.t > 0")
page.evaluateScript("sessionStorage.setItem = () => { throw new Error('storage disabled'); };")
page.evaluateScript(GameSite.preservePlace)
precondition(page.exception != nil)
page.exception = nil
precondition(page.evaluateScript("clicks === 5").toBool())
print("KO-OP confirmed restart and position handoff passed")
