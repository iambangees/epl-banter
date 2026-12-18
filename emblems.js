/* EPL Banter Naija — original club emblems.
   Designed shields/roundels in true club colours with kit patterns
   (stripes, sash, halves, hoops, chevrons) and generic motifs.
   Fallback artwork; real crests load from Wikimedia (data.js) over these. */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.BanterEmblems = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var counter = 0;

  function shapePath(shape) {
    if (shape === "roundel") return null; /* circle */
    if (shape === "hex") return "M50 3 L90 25 V75 L50 97 L10 75 V25 Z";
    return "M50 3 L89 13 V47 C89 71 73 88 50 97 C27 88 11 71 11 47 V13 Z";
  }
  function patternSVG(c) {
    var s = c.secondary, a = c.accent;
    switch (c.pattern) {
      case "stripes":
        return [18, 38, 58, 78].map(function (x) {
          return '<rect x="' + x + '" y="0" width="10" height="100" fill="' + s + '"/>';
        }).join("");
      case "halves":
        return '<rect x="50" y="0" width="50" height="100" fill="' + s + '"/>' +
          '<rect x="48.6" y="0" width="2.8" height="100" fill="' + a + '"/>';
      case "sash":
        return '<polygon points="0,78 78,0 100,0 22,100 0,100" fill="' + s + '"/>' +
          '<polygon points="0,88 88,0 94,0 6,100 0,100" fill="' + a + '" opacity=".85"/>';
      case "hoops":
        return [16, 40, 64].map(function (y) {
          return '<rect x="0" y="' + y + '" width="100" height="11" fill="' + s + '" opacity=".9"/>';
        }).join("");
      case "chevron":
        return '<polyline points="4,66 50,30 96,66" fill="none" stroke="' + s +
          '" stroke-width="13"/><polyline points="4,82 50,46 96,82" fill="none" stroke="' +
          a + '" stroke-width="5" opacity=".9"/>';
      case "band":
        return '<rect x="0" y="58" width="100" height="15" fill="' + s + '"/>' +
          '<rect x="0" y="73" width="100" height="4" fill="' + a + '"/>';
      default: return "";
    }
  }
  function lum(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
  }
  function motifSVG(c) {
    var a = c.accent, starFill = lum(a) < 0.35 ? "#ffffff" : a;
    var badge = '<circle cx="50" cy="42" r="19" fill="rgba(0,0,0,.28)"/>' +
      '<circle cx="50" cy="42" r="19" fill="none" stroke="' + a + '" stroke-width="2.4"/>';
    var m = "";
    switch (c.motif) {
      case "ball":
        m = '<circle cx="50" cy="42" r="11" fill="#fff"/>' +
          '<polygon points="50,35 56,40 53.5,47 46.5,47 44,40" fill="#16202b"/>' +
          '<path d="M50 35 V31 M56 40 L60 38 M53.5 47 L56 51 M46.5 47 L44 51 M44 40 L40 38" stroke="#16202b" stroke-width="1.8"/>';
        break;
      case "wave":
        m = '<path d="M34 46 q5.5-8 11 0 t11 0 t11 0" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' +
          '<path d="M37 37 q4.5-6.5 9 0 t9 0 t9 0" fill="none" stroke="' + a + '" stroke-width="2.8" stroke-linecap="round"/>';
        break;
      case "skyline":
        m = '<path d="M35 53 V40 h6 v-6 h6 v8 h6 v-11 h6 v9 h6 v13 Z" fill="#fff"/>' +
          '<circle cx="60" cy="34" r="3" fill="' + a + '"/>';
        break;
      case "sun":
        m = '<circle cx="50" cy="42" r="7.5" fill="' + a + '"/>' +
          [0, 45, 90, 135, 180, 225, 270, 315].map(function (deg) {
            var r = deg * Math.PI / 180;
            return '<line x1="' + (50 + 10 * Math.cos(r)).toFixed(1) + '" y1="' + (42 + 10 * Math.sin(r)).toFixed(1) +
              '" x2="' + (50 + 14.5 * Math.cos(r)).toFixed(1) + '" y2="' + (42 + 14.5 * Math.sin(r)).toFixed(1) +
              '" stroke="' + a + '" stroke-width="2.6" stroke-linecap="round"/>';
          }).join("");
        break;
      case "flame":
        m = '<path d="M50 29 c5 7 10 10 10 17 a10 10 0 1 1-20 0 c0-5 3-8 5-11 1 3 2.5 4.5 5 5.5z" fill="' + c.secondary + '"/>';
        break;
      case "hex":
        m = '<polygon points="50,30 61,36.5 61,49.5 50,56 39,49.5 39,36.5" fill="none" stroke="#fff" stroke-width="3"/>' +
          '<circle cx="50" cy="43" r="4.5" fill="' + a + '"/>';
        break;
      case "chevron":
        m = '<polyline points="37,50 50,36 63,50" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<polyline points="40,56 50,45 60,56" fill="none" stroke="' + a + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
        break;
      default: /* star */
        m = '<path d="M50 30 l3.7 7.9 8.6 1 -6.4 5.9 1.7 8.5 -7.6-4.3 -7.6 4.3 1.7-8.5 -6.4-5.9 8.6-1z" fill="' +
          starFill + '"/>';
    }
    return badge + m;
  }
  function emblemSVG(c, size, cls) {
    size = size || 48;
    var id = "emb" + (++counter) + c.id;
    var path = shapePath(c.shape);
    var shapeEl = path
      ? '<path d="' + path + '" fill="' + c.primary + '"/>'
      : '<circle cx="50" cy="50" r="47" fill="' + c.primary + '"/>';
    var clipEl = path
      ? '<clipPath id="' + id + '"><path d="' + path + '"/></clipPath>'
      : '<clipPath id="' + id + '"><circle cx="50" cy="50" r="47"/></clipPath>';
    var outline = path
      ? '<path d="' + path + '" fill="none" stroke="' + c.accent + '" stroke-width="3"/>'
      : '<circle cx="50" cy="50" r="45.5" fill="none" stroke="' + c.accent + '" stroke-width="3"/>' +
        '<circle cx="50" cy="50" r="39" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.6"/>';
    var year = size >= 44
      ? '<g><rect x="31" y="76" width="38" height="14" rx="7" fill="rgba(0,0,0,.55)"/>' +
        '<text x="50" y="86.5" text-anchor="middle" font-family="Inter,system-ui,sans-serif" ' +
        'font-size="9.5" font-weight="800" letter-spacing="1.5" fill="#fff">' + c.founded + "</text></g>"
      : "";
    return '<svg class="emblem ' + (cls || "") + '" width="' + size + '" height="' + size +
      '" viewBox="0 0 100 100" role="img" aria-label="' + c.name + ' emblem (original design)">' +
      "<defs>" + clipEl + "</defs>" + shapeEl +
      '<g clip-path="url(#' + id + ')">' + patternSVG(c) + "</g>" +
      motifSVG(c) + year + outline + "</svg>";
  }

  /* Canvas version for share cards — same design language, simplified. */
  function drawEmblem(x, c, px, py, size) {
    var u = size / 100;
    x.save(); x.translate(px, py); x.scale(u, u);
    function shape() {
      x.beginPath();
      if (c.shape === "roundel") x.arc(50, 50, 47, 0, Math.PI * 2);
      else if (c.shape === "hex") {
        x.moveTo(50, 3); x.lineTo(90, 25); x.lineTo(90, 75); x.lineTo(50, 97);
        x.lineTo(10, 75); x.lineTo(10, 25); x.closePath();
      } else {
        x.moveTo(50, 3); x.lineTo(89, 13); x.lineTo(89, 47);
        x.bezierCurveTo(89, 71, 73, 88, 50, 97);
        x.bezierCurveTo(27, 88, 11, 71, 11, 47); x.lineTo(11, 13); x.closePath();
      }
    }
    shape(); x.fillStyle = c.primary; x.fill();
    x.save(); shape(); x.clip();
    x.fillStyle = c.secondary;
    if (c.pattern === "stripes") [18, 38, 58, 78].forEach(function (sx) { x.fillRect(sx, 0, 10, 100); });
    else if (c.pattern === "halves") x.fillRect(50, 0, 50, 100);
    else if (c.pattern === "sash") {
      x.beginPath(); x.moveTo(0, 78); x.lineTo(78, 0); x.lineTo(100, 0);
      x.lineTo(22, 100); x.lineTo(0, 100); x.closePath(); x.fill();
    } else if (c.pattern === "hoops") [16, 40, 64].forEach(function (sy) { x.fillRect(0, sy, 100, 11); });
    else if (c.pattern === "band") x.fillRect(0, 58, 100, 15);
    else if (c.pattern === "chevron") {
      x.strokeStyle = c.secondary; x.lineWidth = 13; x.beginPath();
      x.moveTo(4, 66); x.lineTo(50, 30); x.lineTo(96, 66); x.stroke();
    }
    x.restore();
    /* motif badge */
    x.beginPath(); x.arc(50, 42, 19, 0, Math.PI * 2);
    x.fillStyle = "rgba(0,0,0,.28)"; x.fill();
    x.strokeStyle = c.accent; x.lineWidth = 2.4; x.stroke();
    var starFill = lum(c.accent) < 0.35 ? "#fff" : c.accent;
    if (c.motif === "skyline") {
      x.fillStyle = "#fff"; x.beginPath();
      x.moveTo(35, 53); x.lineTo(35, 40); x.lineTo(41, 40); x.lineTo(41, 34); x.lineTo(47, 34);
      x.lineTo(47, 42); x.lineTo(53, 42); x.lineTo(53, 31); x.lineTo(59, 31); x.lineTo(59, 40);
      x.lineTo(65, 40); x.lineTo(65, 53); x.closePath(); x.fill();
    } else if (c.motif === "wave" || c.motif === "chevron") {
      x.strokeStyle = "#fff"; x.lineWidth = 4; x.lineCap = "round"; x.beginPath();
      x.moveTo(37, 50); x.lineTo(50, 36); x.lineTo(63, 50); x.stroke();
      x.strokeStyle = starFill; x.lineWidth = 3; x.beginPath();
      x.moveTo(40, 56); x.lineTo(50, 45); x.lineTo(60, 56); x.stroke();
    } else if (c.motif === "hex") {
      x.strokeStyle = "#fff"; x.lineWidth = 3; x.beginPath();
      for (var hi = 0; hi < 6; hi++) {
        var ha = -Math.PI / 2 + hi * Math.PI / 3;
        var hx = 50 + 12 * Math.cos(ha), hy = 43 + 12 * Math.sin(ha);
        if (hi === 0) x.moveTo(hx, hy); else x.lineTo(hx, hy);
      }
      x.closePath(); x.stroke();
      x.beginPath(); x.arc(50, 43, 4.5, 0, Math.PI * 2); x.fillStyle = starFill; x.fill();
    } else if (c.motif === "sun") {
      x.fillStyle = starFill; x.beginPath(); x.arc(50, 42, 7.5, 0, Math.PI * 2); x.fill();
      x.strokeStyle = starFill; x.lineWidth = 2.6; x.lineCap = "round";
      for (var si2 = 0; si2 < 8; si2++) {
        var sa = si2 * Math.PI / 4; x.beginPath();
        x.moveTo(50 + 10 * Math.cos(sa), 42 + 10 * Math.sin(sa));
        x.lineTo(50 + 14.5 * Math.cos(sa), 42 + 14.5 * Math.sin(sa)); x.stroke();
      }
    } else if (c.motif === "ball") {
      x.beginPath(); x.arc(50, 42, 11, 0, Math.PI * 2); x.fillStyle = "#fff"; x.fill();
      x.fillStyle = "#16202b"; x.beginPath();
      x.moveTo(50, 35); x.lineTo(56, 40); x.lineTo(53.5, 47); x.lineTo(46.5, 47); x.lineTo(44, 40);
      x.closePath(); x.fill();
    } else {
      x.fillStyle = starFill;
      x.beginPath();
      for (var i = 0; i < 10; i++) {
        var r = i % 2 ? 6 : 13, ang = -Math.PI / 2 + i * Math.PI / 5;
        var vx = 50 + r * Math.cos(ang), vy = 42 + r * Math.sin(ang);
        if (i === 0) x.moveTo(vx, vy); else x.lineTo(vx, vy);
      }
      x.closePath(); x.fill();
    }
    if (size >= 90) {
      x.fillStyle = "rgba(0,0,0,.55)";
      x.beginPath();
      if (x.roundRect) x.roundRect(31, 76, 38, 14, 7); else x.rect(31, 76, 38, 14);
      x.fill();
      x.fillStyle = "#fff"; x.font = "800 9.5px Inter, system-ui, sans-serif";
      x.textAlign = "center"; x.fillText(String(c.founded), 50, 86.5); x.textAlign = "left";
    }
    shape(); x.strokeStyle = c.accent; x.lineWidth = 3; x.stroke();
    x.restore();
  }


  /* Real crest <img> over original emblem fallback; img removes itself on error. */
  function crestHTML(c, size, cls) {
    size = size || 48;
    if (!c.crest) return emblemSVG(c, size, cls);
    return '<span class="crest-wrap ' + (cls || "") + '" style="width:' + size + 'px;height:' + size + 'px">' +
      emblemSVG(c, size) +
      '<img class="crest" src="' + c.crest + '" alt="' + c.name + ' crest" loading="lazy" ' +
      'width="' + size + '" height="' + size + '" onerror="this.remove()"></span>';
  }
  function loadCrest(c) {
    return new Promise(function (resolve) {
      if (!c.crest || typeof Image === "undefined") return resolve(null);
      var img = new Image(); img.crossOrigin = "anonymous";
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = c.crest;
    });
  }
  function drawCrest(x, c, px, py, size, img) {
    if (img) {
      var r = Math.min(size / img.width, size / img.height);
      var w = img.width * r, h = img.height * r;
      x.drawImage(img, px + (size - w) / 2, py + (size - h) / 2, w, h);
    } else drawEmblem(x, c, px, py, size);
  }
  return { emblemSVG: emblemSVG, drawEmblem: drawEmblem, crestHTML: crestHTML, loadCrest: loadCrest, drawCrest: drawCrest };
});
