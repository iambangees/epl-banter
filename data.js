/* EPL Banter Naija — data. Fixtures verified 2026-12-18 (see SOURCES.md).
   Kickoffs stored in UTC (UK is GMT in December); UI displays WAT.
   Club crests via Wikipedia/Wikimedia (see SOURCES.md); original emblems as fallback. */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.BanterData = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var DATA_VERSION = "2026-12-18";
  /* id, name, short, initials, primary, secondary, onPrimary, rivalId, nickname,
     founded, accent, pattern, shape, motif — emblems are original designs in
     club colours/patterns, never official crests. Years verified 2026-12-18. */
  var CLUBS = [
    ["ars","Arsenal","Arsenal","ARS","#EF0107","#ffffff","#ffffff","tot","the Gunners",1886,"#063672","sash","shield","star"],
    ["avl","Aston Villa","Villa","AVL","#670E36","#95BFE5","#ffffff",null,"the Villans",1874,"#FEEB81","halves","shield","star"],
    ["bou","Bournemouth","Bournemouth","BOU","#DA291C","#000000","#ffffff",null,"the Cherries",1899,"#ffffff","stripes","shield","ball"],
    ["bre","Brentford","Brentford","BRE","#E30613","#ffffff","#ffffff","ful","the Bees",1889,"#000000","stripes","roundel","hex"],
    ["bha","Brighton","Brighton","BHA","#0057B8","#ffffff","#ffffff","cry","the Seagulls",1901,"#FFCD00","stripes","roundel","wave"],
    ["che","Chelsea","Chelsea","CHE","#034694","#ffffff","#ffffff","ars","the Blues",1905,"#DBA111","band","roundel","star"],
    ["cov","Coventry City","Coventry","COV","#59CBE8","#0B1F4A","#06263a",null,"the Sky Blues",1883,"#ffffff","chevron","shield","skyline"],
    ["cry","Crystal Palace","Palace","CRY","#1B458F","#C4122E","#ffffff","bha","the Eagles",1905,"#ffffff","halves","shield","chevron"],
    ["eve","Everton","Everton","EVE","#003399","#ffffff","#ffffff","liv","the Toffees",1878,"#ffffff","band","shield","ball"],
    ["ful","Fulham","Fulham","FUL","#000000","#ffffff","#ffffff","che","the Cottagers",1879,"#CC0000","halves","shield","star"],
    ["hul","Hull City","Hull","HUL","#F5A12D","#000000","#1a1200",null,"the Tigers",1904,"#ffffff","stripes","shield","chevron"],
    ["ips","Ipswich Town","Ipswich","IPS","#0044A9","#ffffff","#ffffff",null,"the Tractor Boys",1878,"#DE2C37","band","shield","ball"],
    ["lee","Leeds United","Leeds","LEE","#FFCD00","#1D428A","#1a1500","mun","the Whites",1919,"#ffffff","sash","roundel","star"],
    ["liv","Liverpool","Liverpool","LIV","#C8102E","#F6EB61","#ffffff","mun","the Reds",1892,"#00B2A9","band","shield","flame"],
    ["mci","Manchester City","Man City","MCI","#6CABDD","#1C2C5B","#0a2239","mun","the Citizens",1880,"#ffffff","hoops","roundel","skyline"],
    ["mun","Manchester United","Man United","MUN","#DA291C","#ffffff","#ffffff","liv","the Red Devils",1878,"#FBE122","chevron","shield","star"],
    ["new","Newcastle United","Newcastle","NEW","#241F20","#ffffff","#ffffff","sun","the Magpies",1892,"#41B6E6","stripes","shield","skyline"],
    ["nfo","Nottingham Forest","Forest","NFO","#DD0000","#ffffff","#ffffff",null,"the Tricky Trees",1865,"#ffffff","chevron","roundel","star"],
    ["sun","Sunderland","Sunderland","SUN","#EB172B","#ffffff","#ffffff","new","the Black Cats",1879,"#000000","stripes","shield","sun"],
    ["tot","Tottenham Hotspur","Spurs","TOT","#132257","#ffffff","#ffffff","ars","the Lilywhites",1882,"#ffffff","halves","shield","star"]
  ];
  var CRESTS = {
    ars: "crests/ars.png",
    avl: "crests/avl.png",
    bou: "crests/bou.png",
    bre: "crests/bre.png",
    bha: "crests/bha.png",
    che: "crests/che.png",
    cov: "crests/cov.png",
    cry: "crests/cry.png",
    eve: "crests/eve.png",
    ful: "crests/ful.png",
    hul: "crests/hul.png",
    ips: "crests/ips.png",
    lee: "crests/lee.png",
    liv: "crests/liv.png",
    mci: "crests/mci.png",
    mun: "crests/mun.png",
    new: "crests/new.png",
    nfo: "crests/nfo.png",
    sun: "crests/sun.png",
    tot: "crests/tot.png",
  };
  CLUBS = CLUBS.map(function (c) {
    return { id: c[0], name: c[1], short: c[2], initials: c[3], primary: c[4],
      secondary: c[5], onPrimary: c[6], rival: c[7], nickname: c[8], founded: c[9],
      accent: c[10], pattern: c[11], shape: c[12], motif: c[13], crest: CRESTS[c[0]] };
  });
  /* [matchweek, home, away, kickoffUTC, bigGame] — festive run MW16–19 */
  var F = [
    [16,"bre","new","2026-12-19T12:30:00Z",0],[16,"bou","cov","2026-12-19T15:00:00Z",0],
    [16,"lee","ful","2026-12-19T15:00:00Z",0],[16,"mci","hul","2026-12-19T15:00:00Z",0],
    [16,"liv","tot","2026-12-19T17:30:00Z",1],
    [16,"bha","ips","2026-12-20T14:00:00Z",0],[16,"sun","cry","2026-12-20T14:00:00Z",0],
    [16,"nfo","eve","2026-12-20T14:00:00Z",0],[16,"ars","mun","2026-12-20T16:30:00Z",1],
    [16,"che","avl","2026-12-21T20:00:00Z",1],
    [17,"avl","lee","2026-12-26T12:30:00Z",0],[17,"eve","sun","2026-12-26T15:00:00Z",0],
    [17,"ful","bha","2026-12-26T15:00:00Z",0],[17,"ips","bre","2026-12-26T15:00:00Z",0],
    [17,"tot","bou","2026-12-26T15:00:00Z",0],[17,"hul","liv","2026-12-26T17:30:00Z",1],
    [17,"new","mci","2026-12-26T20:00:00Z",1],
    [17,"cov","che","2026-12-27T14:00:00Z",0],[17,"mun","nfo","2026-12-27T16:30:00Z",1],
    [17,"cry","ars","2026-12-27T19:00:00Z",1],
    [18,"hul","lee","2026-12-29T19:30:00Z",0],[18,"tot","bha","2026-12-29T19:30:00Z",0],
    [18,"eve","mci","2026-12-29T20:15:00Z",1],
    [18,"cov","bre","2026-12-30T19:30:00Z",0],[18,"cry","bou","2026-12-30T19:30:00Z",0],
    [18,"ful","ars","2026-12-30T19:30:00Z",1],[18,"mun","sun","2026-12-30T19:30:00Z",0],
    [18,"new","nfo","2026-12-30T19:30:00Z",0],[18,"avl","liv","2026-12-30T20:15:00Z",1],
    [18,"ips","che","2026-12-30T20:15:00Z",0],
    [19,"lee","eve","2027-01-01T20:00:00Z",0],
    [19,"bha","mun","2027-01-02T12:30:00Z",1],[19,"ars","ips","2027-01-02T15:00:00Z",0],
    [19,"bre","cry","2027-01-02T15:00:00Z",0],[19,"liv","cov","2027-01-02T15:00:00Z",0],
    [19,"nfo","ful","2027-01-02T15:00:00Z",0],[19,"sun","hul","2027-01-02T15:00:00Z",0],
    [19,"bou","avl","2027-01-02T17:30:00Z",0],
    [19,"che","new","2027-01-03T14:00:00Z",1],[19,"mci","tot","2027-01-03T16:30:00Z",1]
  ];
  var FIXTURES = F.map(function (f) {
    return { id: "mw" + f[0] + "-" + f[1] + "-" + f[2], mw: f[0], home: f[1],
      away: f[2], kickoff: f[3], big: !!f[4] };
  });
  /* Original banter lines. {club} {opp} {rival} {score}. No copied chants. */
  var BANTER = {
    prematch: [
      "{club} matchday. {opp} fans, hope you have eaten, because today will be long.",
      "It is {club} o'clock. {opp}, no hiding place today.",
      "Festive football, {club} style. {opp} are just the guests at our party.",
      "Ninety minutes of {club}. {opp} supporters, bring water, bring patience.",
      "Today we do not negotiate. {club} all the way, {opp} can watch and learn."
    ],
    prematchPidgin: [
      "Na {club} day be this. {opp} fans, una don chop? Because today go long.",
      "{club} don land. {opp}, no place to hide today o.",
      "Festive ball na our own. {opp} na just visitor for this party.",
      "Ninety minutes, full {club}. {opp} people, carry water, carry patience.",
      "Today no negotiation. {club} till end, {opp} fit watch learn."
    ],
    taunt: [
      "{rival} fans are very quiet today. We see you. We always see you.",
      "Checking on {rival} supporters. Blink twice if you need help.",
      "{rival} group chat must be on silent mode right now.",
      "Somewhere, a {rival} fan is drafting excuses already. We can smell it.",
      "{rival} fans talking about next season in December. Classic."
    ],
    tauntPidgin: [
      "{rival} fans don quiet today. We dey see una. We always dey see una.",
      "Make I check {rival} people. Blink two times if una need help.",
      "{rival} group chat don enter silent mode be that.",
      "Somewhere, {rival} fan don dey draft excuse. We fit smell am.",
      "{rival} fans dey talk next season for December. Classic behaviour."
    ],
    win: [
      "FULL TIME: {score}. {club} collect the points, {opp} collect the lesson.",
      "{score}. That is how {club} do festive football. {opp}, safe journey home.",
      "Three points in the bag. {club} {score} — tell {rival} fans we said hi.",
      "{score} and it was not even stressful. {club} are simply built different."
    ],
    winPidgin: [
      "FULL TIME: {score}. {club} collect points, {opp} collect lesson.",
      "{score}. Na so {club} dey do festive ball. {opp}, safe journey.",
      "Three points don enter bag. {club} {score} — tell {rival} fans say we greet them.",
      "{score}, e no even stress us. {club} just different."
    ],
    loss: [
      "Full time {score}. Painful, but {club} till I die. We go again next match.",
      "{score}. Today was not our day. {club} fans do not run, we reload.",
      "We take the L, we keep the faith. {club} forever, {opp} enjoy it while it lasts."
    ],
    lossPidgin: [
      "Full time {score}. E pain, but na {club} till end. Next match we go again.",
      "{score}. Today no be our day. {club} fans no dey run, we dey reload.",
      "We collect the L, we hold faith. {club} forever. {opp}, enjoy am while e last."
    ],
    draw: [
      "Full time {score}. A point each. {club} wanted more, {opp} survived.",
      "{score}. Nobody blinked. {club} take the point and move.",
      "Shared points, unshared opinions. {club} {score}."
    ],
    drawPidgin: [
      "Full time {score}. One point each. {club} want more, {opp} survive.",
      "{score}. Nobody blink. {club} collect point, we move.",
      "Points shared, opinion no share. {club} {score}."
    ],
    /* Festive Pass pack — extra lines */
    pass: [
      "Pass holder energy: {club} predictions locked, banter loaded, rivals warned.",
      "Festive run, full access. {club} every matchweek, no missing games.",
      "While others guess the big games, we call every score. {club} way."
    ],
    passPidgin: [
      "Pass holder energy: {club} prediction lock, banter load, rivals don hear warning.",
      "Festive run, full access. {club} every matchweek, no game go miss.",
      "As others dey guess big game, we dey call every score. Na {club} way."
    ]
  };
  return { DATA_VERSION: DATA_VERSION, CLUBS: CLUBS, FIXTURES: FIXTURES, BANTER: BANTER,
    PASS_STARS: 50, PASS_DAYS: 30 };
});
