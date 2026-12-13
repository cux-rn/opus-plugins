// SPDX-License-Identifier: GPL-3.0-or-later
// Audius for Opus: https://docs.audius.org (public API; requests carry app_name as Audius asks).
// No User-Agent of our own: Opus sends "OpusPlugin/audius-music".

var API = "https://discoveryprovider.audius.co/v1";
var APP = "opus_plugin";
var HEADERS = { "Accept": "application/json" };

function onLoad() {
  opus.log("Audius provider ready.");
}

function searchTracks(query) {
  var kw = String((query && query.keyword) || "").trim();
  if (!kw) return [];
  var url = API + "/tracks/search?query=" + encodeURIComponent(kw) + "&app_name=" + APP;
  var resp = opus.httpRequest("GET", url, HEADERS, "");
  if (!resp || !resp.ok || !resp.body) return [];
  var data = null;
  try { data = JSON.parse(resp.body); } catch (e) { return []; }
  var list = data && Array.isArray(data.data) ? data.data : [];
  var out = [];
  for (var i = 0; i < list.length && out.length < 8; ++i) {
    var t = list[i];
    if (!t || !t.id || !t.title) continue;
    var art = t.artwork || {};
    out.push({
      id: String(t.id),
      title: String(t.title),
      artist: String((t.user && t.user.name) || ""),
      album: String(t.genre || ""),
      duration: Number(t.duration || 0),
      coverUrl: String(art["480x480"] || art["1000x1000"] || art["150x150"] || ""),
      streamUrl: API + "/tracks/" + encodeURIComponent(String(t.id)) + "/stream?app_name=" + APP,
      source: "Audius",
      badge: "Full track"
    });
  }
  return out;
}
