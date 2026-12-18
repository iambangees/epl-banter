# Sources — verified 2026-12-18

## Fixtures (Matchweeks 16–19, 19 Dec 2026 – 3 Jan 2027)
Cross-checked across multiple published schedules of the Premier League's
confirmed festive fixture list (MW16–20 dates/times confirmed by the league):
- talkSPORT festive schedule (full MW16–20 list with UK kick-off times):
  https://talksport.com/football/4685107/premier-league-christmas-fixture-schedule-dates-times-radio-tv-boxing-day/
- NBC Sports 2026-27 schedule (MW16–19, ET times consistent with GMT):
  https://www.nbcsports.com/soccer/news/premier-league-schedule-for-2026-27-season-released
- Radio Times TV schedule 2026/27 (televised picks, UK times):
  https://www.radiotimes.com/tv/sport/football/premier-league-2026-27-tv/
- Sportradar season schedule (WAT times, venues) corroborated MW16–18.

UK is on GMT in December; WAT = GMT+1. Kickoffs stored in UTC in
site/data.js, displayed in WAT. Plan's weekend list was correct as written.

## Results policy
No live-scores API. Full-time results are entered ONLY by the owner via the
setup-key endpoint after verifying the score from an official/broadcast
source. The app never invents or scrapes a result; until entered, fixtures
show "awaiting verified result".

## Clubs
20 clubs of the 2026/27 Premier League season as per the fixture list
(incl. Coventry City, Hull City, Ipswich Town, Sunderland, Leeds United).
Club crest images: Wikipedia/Wikimedia thumbnails (upload/thumb.wikimedia.org),
resolved from each club article infobox 2026-12-18, all 20 verified HTTP 200
image/png with CORS *. URLs in site/data.js CRESTS. Original emblems
(site/emblems.js) remain as offline/error fallback under each crest.
Founding years + nicknames verified 2026-12-18 against published 2026/27 club
lists, e.g. Forest 1865, Villa 1874, Man United/Everton/Ipswich 1878, Man City
1880 (St Mark's), Spurs 1882, Coventry 1883, Arsenal 1886, Brentford 1889,
Liverpool/Newcastle 1892, Bournemouth 1899, Brighton 1901, Hull 1904,
Chelsea/Palace 1905 (professional club), Leeds 1919:
- https://premierleaguenewsnow.com/2026/12/14/oldest-club-premier-league-founding-years/
- https://sportsfoundation.org/premier-league-teams/

## Crest URLs
- ars: https://thumb.wikimedia.org/wikipedia/en/thumb/5/53/Arsenal_FC.svg/250px-Arsenal_FC.svg.png
- avl: https://thumb.wikimedia.org/wikipedia/en/thumb/9/9a/Aston_Villa_FC_new_crest.svg/250px-Aston_Villa_FC_new_crest.svg.png
- bou: https://thumb.wikimedia.org/wikipedia/en/thumb/e/e5/AFC_Bournemouth_%282013%29.svg/250px-AFC_Bournemouth_%282013%29.svg.png
- bre: https://thumb.wikimedia.org/wikipedia/en/thumb/2/2a/Brentford_FC_crest.svg/250px-Brentford_FC_crest.svg.png
- bha: https://thumb.wikimedia.org/wikipedia/en/thumb/d/d0/Brighton_and_Hove_Albion_FC_crest.svg/250px-Brighton_and_Hove_Albion_FC_crest.svg.png
- che: https://thumb.wikimedia.org/wikipedia/en/thumb/c/cc/Chelsea_FC.svg/250px-Chelsea_FC.svg.png
- cov: https://thumb.wikimedia.org/wikipedia/en/thumb/7/7b/Coventry_City_FC_crest.svg/250px-Coventry_City_FC_crest.svg.png
- cry: https://thumb.wikimedia.org/wikipedia/en/thumb/a/a2/Crystal_Palace_FC_logo_%282022%29.svg/250px-Crystal_Palace_FC_logo_%282022%29.svg.png
- eve: https://thumb.wikimedia.org/wikipedia/en/thumb/7/7c/Everton_FC_logo.svg/250px-Everton_FC_logo.svg.png
- ful: https://thumb.wikimedia.org/wikipedia/en/thumb/e/eb/Fulham_FC_%28shield%29.svg/250px-Fulham_FC_%28shield%29.svg.png
- hul: https://thumb.wikimedia.org/wikipedia/en/thumb/5/54/Hull_City_A.F.C._logo.svg/250px-Hull_City_A.F.C._logo.svg.png
- ips: https://thumb.wikimedia.org/wikipedia/en/thumb/4/43/Ipswich_Town.svg/250px-Ipswich_Town.svg.png
- lee: https://thumb.wikimedia.org/wikipedia/en/thumb/5/54/Leeds_United_F.C._logo.svg/250px-Leeds_United_F.C._logo.svg.png
- liv: https://thumb.wikimedia.org/wikipedia/en/thumb/0/0c/Liverpool_FC.svg/250px-Liverpool_FC.svg.png
- mci: https://thumb.wikimedia.org/wikipedia/en/thumb/e/eb/Manchester_City_FC_badge.svg/250px-Manchester_City_FC_badge.svg.png
- mun: https://thumb.wikimedia.org/wikipedia/en/thumb/7/7a/Manchester_United_FC_crest.svg/250px-Manchester_United_FC_crest.svg.png
- new: https://thumb.wikimedia.org/wikipedia/en/thumb/8/87/Newcastle_United_FC_2026_crest.svg/250px-Newcastle_United_FC_2026_crest.svg.png
- nfo: https://thumb.wikimedia.org/wikipedia/en/thumb/e/e5/Nottingham_Forest_F.C._logo.svg/250px-Nottingham_Forest_F.C._logo.svg.png
- sun: https://thumb.wikimedia.org/wikipedia/en/thumb/7/77/Logo_Sunderland.svg/250px-Logo_Sunderland.svg.png
- tot: https://thumb.wikimedia.org/wikipedia/en/thumb/b/b4/Tottenham_Hotspur.svg/250px-Tottenham_Hotspur.svg.png
