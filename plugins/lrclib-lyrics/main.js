// SPDX-License-Identifier: GPL-3.0-or-later
// LRCLIB lyrics for Opus: https://lrclib.net/docs (open API, no key).

function onLoad() {
  opus.log("LRCLIB lyrics provider ready (asks only when you look for lyrics).");
}

function searchLyrics(query) {
  var title = String((query && query.title) || "").trim();
  var artist = String((query && query.artist) || "").trim();
  if (!title) {
    return [];
  }
  var url = "https://lrclib.net/api/search?track_name=" + encodeURIComponent(title);
  if (artist) {
    url += "&artist_name=" + encodeURIComponent(artist);
  }
  var resp = opus.httpGet(url);
  if (!resp || !resp.ok || !resp.body) {
    return [];
  }
  var rows = [];
  try {
    rows = JSON.parse(resp.body);
  } catch (e) {
    return [];
  }
  if (!Array.isArray(rows)) {
    return [];
  }
  var out = [];
  for (var i = 0; i < rows.length && out.length < 10; ++i) {
    var row = rows[i] || {};
    var synced = String(row.syncedLyrics || "").trim();
    var plain = String(row.plainLyrics || "").trim();
    var text = synced || plain;
    if (!text) {
      continue;
    }
    out.push({
      title: String(row.trackName || title),
      artist: String(row.artistName || artist),
      synced: synced.length > 0,
      lyrics: text
    });
  }
  return out;
}
