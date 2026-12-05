# Changelog

## [0.125.3](https://github.com/renatoaug/platjourney/compare/v0.125.2...v0.125.3) (2026-12-05)

### Bug Fixes

* **ai:** nexo does not guess what counts for a trophy, searches when unsure, corrects once ([#318](https://github.com/renatoaug/platjourney/issues/318)) ([f3ca660](https://github.com/renatoaug/platjourney/commit/f3ca660f2a734081b7af8f6102a0c382fe61d1fa))

## [0.125.2](https://github.com/renatoaug/platjourney/compare/v0.125.1...v0.125.2) (2026-12-05)

### Bug Fixes

* **server:** retry a left game's recap, and answer once the player picks the game ([#317](https://github.com/renatoaug/platjourney/issues/317)) ([7e6f957](https://github.com/renatoaug/platjourney/commit/7e6f9574e5f3782e8c803a25455db268f224c778))

## [0.125.1](https://github.com/renatoaug/platjourney/compare/v0.125.0...v0.125.1) (2026-12-05)

### Bug Fixes

* **nexo:** answer in the trophy's game, and overviews as a short ordered list ([#316](https://github.com/renatoaug/platjourney/issues/316)) ([e3395c2](https://github.com/renatoaug/platjourney/commit/e3395c2ebbf2a34d04c8b66324ff6a2cb11434bd))

## [0.125.0](https://github.com/renatoaug/platjourney/compare/v0.124.1...v0.125.0) (2026-12-05)

### Features

* **notices:** tell trophies once per sitting, only the standouts right away ([#315](https://github.com/renatoaug/platjourney/issues/315)) ([1173da7](https://github.com/renatoaug/platjourney/commit/1173da7ea599091fd56fdb4ee4b07f6a47f5543a))

## [0.124.1](https://github.com/renatoaug/platjourney/compare/v0.124.0...v0.124.1) (2026-12-05)

### Bug Fixes

* **server:** a session plan is charged only when saved, with a progress session when nothing pops ([#314](https://github.com/renatoaug/platjourney/issues/314)) ([77d9b39](https://github.com/renatoaug/platjourney/commit/77d9b391e4e04e51a42a4acdd278a19f6ebbcafa))

## [0.124.0](https://github.com/renatoaug/platjourney/compare/v0.123.18...v0.124.0) (2026-12-04)

### Features

* **web:** a calmer home, sidebar and account menu on desktop and phone ([#313](https://github.com/renatoaug/platjourney/issues/313)) ([dafffcf](https://github.com/renatoaug/platjourney/commit/dafffcf408f193bbdad69097c3fe4035d3ca992d))

## [0.123.18](https://github.com/renatoaug/platjourney/compare/v0.123.17...v0.123.18) (2026-12-04)

### Performance Improvements

* **db:** index lookups by date and stop reading whole tables for lists ([#312](https://github.com/renatoaug/platjourney/issues/312)) ([ab2e317](https://github.com/renatoaug/platjourney/commit/ab2e317c6deac6046667d9659d56039b737eca9b))

## [0.123.17](https://github.com/renatoaug/platjourney/compare/v0.123.16...v0.123.17) (2026-12-04)

### Bug Fixes

* **ai:** nexo answers a bare app download question with the store links ([#311](https://github.com/renatoaug/platjourney/issues/311)) ([2252ad9](https://github.com/renatoaug/platjourney/commit/2252ad98aad5965dd1588706a6ff7863d66c2e8e))

## [0.123.16](https://github.com/renatoaug/platjourney/compare/v0.123.15...v0.123.16) (2026-12-04)

### Bug Fixes

* **server:** account recovery also reads About me by PSN ID ([#310](https://github.com/renatoaug/platjourney/issues/310)) ([5addfbe](https://github.com/renatoaug/platjourney/commit/5addfbe8300a83d163f6822096af36d4667e9ee1))

## [0.123.15](https://github.com/renatoaug/platjourney/compare/v0.123.14...v0.123.15) (2026-12-04)

### Bug Fixes

* **ai:** session plans time each step honestly instead of filling the session ([#308](https://github.com/renatoaug/platjourney/issues/308)) ([8f18ece](https://github.com/renatoaug/platjourney/commit/8f18ece67a2f6dcb835f8c9afd1bb626dc17e8cd))

## [0.123.14](https://github.com/renatoaug/platjourney/compare/v0.123.13...v0.123.14) (2026-12-04)

### Bug Fixes

* **server:** a failed account recovery says why, to the player and in the log ([#306](https://github.com/renatoaug/platjourney/issues/306)) ([27f4d4b](https://github.com/renatoaug/platjourney/commit/27f4d4b4609153939086d3c293241c6371446513))

## [0.123.13](https://github.com/renatoaug/platjourney/compare/v0.123.12...v0.123.13) (2026-12-04)

### Bug Fixes

* **ai:** a question asked again gets a kind answer that fits when it was asked ([#305](https://github.com/renatoaug/platjourney/issues/305)) ([061bdbc](https://github.com/renatoaug/platjourney/commit/061bdbcac14a635a59d5fe94e2358d1e01022fa6))

## [0.123.12](https://github.com/renatoaug/platjourney/compare/v0.123.11...v0.123.12) (2026-12-04)

### Bug Fixes

* **server:** profiles stay out of search ([#304](https://github.com/renatoaug/platjourney/issues/304)) ([c014f11](https://github.com/renatoaug/platjourney/commit/c014f113cf74f21bc87c41e16689de14a580d9be))

## [0.123.11](https://github.com/renatoaug/platjourney/compare/v0.123.10...v0.123.11) (2026-12-04)

### Bug Fixes

* **ai:** nexo does not rebuild a trophy it already explained in the chat ([#303](https://github.com/renatoaug/platjourney/issues/303)) ([66d4ca1](https://github.com/renatoaug/platjourney/commit/66d4ca148201be18d345f86d09dd0bf1fe385fa2))

## [0.123.10](https://github.com/renatoaug/platjourney/compare/v0.123.9...v0.123.10) (2026-12-04)

### Bug Fixes

* **ai:** nexo says the counter comes without names, not that the player can't see ([#302](https://github.com/renatoaug/platjourney/issues/302)) ([93b17f4](https://github.com/renatoaug/platjourney/commit/93b17f4ef92440cc7d86917cd8d71fecb7e545ac))

## [0.123.9](https://github.com/renatoaug/platjourney/compare/v0.123.8...v0.123.9) (2026-12-04)

### Bug Fixes

* **ai:** nexo cuts obvious steps and does not repeat itself ([#301](https://github.com/renatoaug/platjourney/issues/301)) ([4c87041](https://github.com/renatoaug/platjourney/commit/4c87041377346827c71bd699e93b9428a0963d3e))

## [0.123.8](https://github.com/renatoaug/platjourney/compare/v0.123.7...v0.123.8) (2026-12-04)

### Bug Fixes

* **ai:** nexo keeps its facts straight across a conversation ([#300](https://github.com/renatoaug/platjourney/issues/300)) ([d12b630](https://github.com/renatoaug/platjourney/commit/d12b6300eb32b7496e6cc54a3d1698552c4ba701))

## [0.123.7](https://github.com/renatoaug/platjourney/compare/v0.123.6...v0.123.7) (2026-12-03)

### Bug Fixes

* **ai:** nexo answers carry the detail a player needs ([#299](https://github.com/renatoaug/platjourney/issues/299)) ([1e1ab3b](https://github.com/renatoaug/platjourney/commit/1e1ab3b4d245f1ea52600c134ea7f0106bab2c8b))

## [0.123.6](https://github.com/renatoaug/platjourney/compare/v0.123.5...v0.123.6) (2026-12-03)

## [0.123.5](https://github.com/renatoaug/platjourney/compare/v0.123.4...v0.123.5) (2026-12-03)

### Bug Fixes

* **web:** center the tablet menu's icons ([#297](https://github.com/renatoaug/platjourney/issues/297)) ([60270b2](https://github.com/renatoaug/platjourney/commit/60270b22250f44d0b872524f8537a26ffe22e7de))

## [0.123.4](https://github.com/renatoaug/platjourney/compare/v0.123.3...v0.123.4) (2026-12-03)

### Bug Fixes

* **ai:** nexo builds the route it is asked for instead of offering it ([#296](https://github.com/renatoaug/platjourney/issues/296)) ([82abf75](https://github.com/renatoaug/platjourney/commit/82abf7520899b232c6c6f1118e5273b53a90009c))

## [0.123.3](https://github.com/renatoaug/platjourney/compare/v0.123.2...v0.123.3) (2026-12-03)

### Bug Fixes

* **web:** hold back the browser's own install banner ([#295](https://github.com/renatoaug/platjourney/issues/295)) ([a683d5c](https://github.com/renatoaug/platjourney/commit/a683d5c37f36614f15b0a3e6105593fda9aabc8a))

## [0.123.2](https://github.com/renatoaug/platjourney/compare/v0.123.1...v0.123.2) (2026-12-03)

### Bug Fixes

* **server:** silence a phone browser only when the native app took the notice ([#294](https://github.com/renatoaug/platjourney/issues/294)) ([e4b187e](https://github.com/renatoaug/platjourney/commit/e4b187ebe89a55d995c7377e909664fa8f7dd71d))

## [0.123.1](https://github.com/renatoaug/platjourney/compare/v0.123.0...v0.123.1) (2026-12-03)

### Bug Fixes

* **web:** room on the journey road, a solid conversations sheet and real links in answers ([#293](https://github.com/renatoaug/platjourney/issues/293)) ([6417829](https://github.com/renatoaug/platjourney/commit/64178292b7c4aa4a47c0e4454977cf03968ba5e6))

## [0.123.0](https://github.com/renatoaug/platjourney/compare/v0.122.4...v0.123.0) (2026-12-03)

### Features

* **web:** point phone browsers to the native app, and invite to notices only in it ([#292](https://github.com/renatoaug/platjourney/issues/292)) ([c50ee07](https://github.com/renatoaug/platjourney/commit/c50ee07ef38ba6f4adbff29bd4f8ef7a8dd05d61))

## [0.122.4](https://github.com/renatoaug/platjourney/compare/v0.122.3...v0.122.4) (2026-12-02)

### Bug Fixes

* **ai:** nexo explains every trophy when asked which ones can be done ([#291](https://github.com/renatoaug/platjourney/issues/291)) ([b7631eb](https://github.com/renatoaug/platjourney/commit/b7631eb1b945ba8acd9e0f3e88cb0ba5a320688b))

## [0.122.3](https://github.com/renatoaug/platjourney/compare/v0.122.2...v0.122.3) (2026-12-02)

### Bug Fixes

* **ai:** nexo answers as itself and trusts the guide's missable list ([#290](https://github.com/renatoaug/platjourney/issues/290)) ([00ab18b](https://github.com/renatoaug/platjourney/commit/00ab18bdf61a29f3694ec4b1e9a38bb1de4474bd))

## [0.122.2](https://github.com/renatoaug/platjourney/compare/v0.122.1...v0.122.2) (2026-12-02)

### Bug Fixes

* **ai:** nexo warns only about missables that touch the answer ([#289](https://github.com/renatoaug/platjourney/issues/289)) ([ee24861](https://github.com/renatoaug/platjourney/commit/ee248611987219df294783896583879bb71ecf14))

## [0.122.1](https://github.com/renatoaug/platjourney/compare/v0.122.0...v0.122.1) (2026-12-02)

### Bug Fixes

* **ai:** nexo lists one item per line with how many of each, and a glued source line still links ([#288](https://github.com/renatoaug/platjourney/issues/288)) ([70bd2bc](https://github.com/renatoaug/platjourney/commit/70bd2bc39428155106434de3a5dc0218f99ddb3a))

## [0.122.0](https://github.com/renatoaug/platjourney/compare/v0.121.6...v0.122.0) (2026-12-02)

### Features

* **ai:** guides are researched in English and translated to pt-BR ([#287](https://github.com/renatoaug/platjourney/issues/287)) ([ea308fb](https://github.com/renatoaug/platjourney/commit/ea308fbd49cbce5a4ca67c89b48cef7b7e60637d))

## [0.121.6](https://github.com/renatoaug/platjourney/compare/v0.121.5...v0.121.6) (2026-12-02)

### Bug Fixes

* nexo searches for detail it lacks and keeps every fact; chapter edge shows in Safari ([#286](https://github.com/renatoaug/platjourney/issues/286)) ([2a25dd0](https://github.com/renatoaug/platjourney/commit/2a25dd04b61f800497859639bcfabf3915f09d4f))

## [0.121.5](https://github.com/renatoaug/platjourney/compare/v0.121.4...v0.121.5) (2026-12-02)

### Bug Fixes

* **ai:** nexo talks like a player and links each collection set to the map ([#285](https://github.com/renatoaug/platjourney/issues/285)) ([a131fe1](https://github.com/renatoaug/platjourney/commit/a131fe1f6d6618a81d86e5dc57d69b0549f3d0f9))

## [0.121.4](https://github.com/renatoaug/platjourney/compare/v0.121.3...v0.121.4) (2026-12-02)

### Bug Fixes

* **ai:** the map link says what it opens, and the chapter line shows on phones ([#284](https://github.com/renatoaug/platjourney/issues/284)) ([a32990d](https://github.com/renatoaug/platjourney/commit/a32990dfa2c6a0b80d7986d05a638c06147ab22a))

## [0.121.3](https://github.com/renatoaug/platjourney/compare/v0.121.2...v0.121.3) (2026-12-01)

### Bug Fixes

* **web:** a stretch's stop reads when it falls, not its whole range ([#283](https://github.com/renatoaug/platjourney/issues/283)) ([b49719e](https://github.com/renatoaug/platjourney/commit/b49719e5f94194bb97be826964299e5d4490e08c))

## [0.121.2](https://github.com/renatoaug/platjourney/compare/v0.121.1...v0.121.2) (2026-12-01)

### Bug Fixes

* **web:** every stop's label on the road says when the trophy falls ([#282](https://github.com/renatoaug/platjourney/issues/282)) ([2d4a1e5](https://github.com/renatoaug/platjourney/commit/2d4a1e5dfb30d4d5d79379d9ec40181499290131))

## [0.121.1](https://github.com/renatoaug/platjourney/compare/v0.121.0...v0.121.1) (2026-12-01)

### Bug Fixes

* **ai:** nexo says why the journey's next trophy is next, and never guesses where the player is ([#281](https://github.com/renatoaug/platjourney/issues/281)) ([a603eb4](https://github.com/renatoaug/platjourney/commit/a603eb480ea4c7ad315aff83958bf07b8f875754))

## [0.121.0](https://github.com/renatoaug/platjourney/compare/v0.120.3...v0.121.0) (2026-12-01)

### Features

* **web:** nexo drawn like the buddies, alive like them ([#280](https://github.com/renatoaug/platjourney/issues/280)) ([1d72350](https://github.com/renatoaug/platjourney/commit/1d72350934d3eec702e421cf3267ed63dee411a3))

## [0.120.3](https://github.com/renatoaug/platjourney/compare/v0.120.2...v0.120.3) (2026-12-01)

### Bug Fixes

* **web:** the guide says when a trophy opens, and players get a line of their own ([#279](https://github.com/renatoaug/platjourney/issues/279)) ([3c2aa04](https://github.com/renatoaug/platjourney/commit/3c2aa04dc033fb983a1e288c348849e9f290526d))

## [0.120.2](https://github.com/renatoaug/platjourney/compare/v0.120.1...v0.120.2) (2026-12-01)

### Bug Fixes

* **web:** the road follows where players earn hunts, and nexo is always friendly ([#278](https://github.com/renatoaug/platjourney/issues/278)) ([ca4a93c](https://github.com/renatoaug/platjourney/commit/ca4a93c513ea7c40c92d027d64018043a3247f65))

## [0.120.1](https://github.com/renatoaug/platjourney/compare/v0.120.0...v0.120.1) (2026-12-01)

### Bug Fixes

* **ai:** nexo knows the app's screens and points at one next trophy ([#277](https://github.com/renatoaug/platjourney/issues/277)) ([559b329](https://github.com/renatoaug/platjourney/commit/559b3295d1871ca0e0c52035486422a5b3cc2c10))

## [0.120.0](https://github.com/renatoaug/platjourney/compare/v0.119.2...v0.120.0) (2026-12-01)

### Features

* **web:** one game page with the journey as a road ([#276](https://github.com/renatoaug/platjourney/issues/276)) ([76ae682](https://github.com/renatoaug/platjourney/commit/76ae682077137eac601cb553ee4a0e0dc0b2ec55))

## [0.119.2](https://github.com/renatoaug/platjourney/compare/v0.119.1...v0.119.2) (2026-12-01)

### Bug Fixes

* **ai:** nexo's not-yet answer in english also searches the web ([#275](https://github.com/renatoaug/platjourney/issues/275)) ([3b38506](https://github.com/renatoaug/platjourney/commit/3b38506e7aada140e5435b50ee0250a633b864a1))

## [0.119.1](https://github.com/renatoaug/platjourney/compare/v0.119.0...v0.119.1) (2026-12-01)

### Bug Fixes

* **ai:** nexo tells the game's map from the app's and searches when it does not know ([#274](https://github.com/renatoaug/platjourney/issues/274)) ([03d5f56](https://github.com/renatoaug/platjourney/commit/03d5f5633c6e99a78842b3cf642901ec30cfcc67))

## [0.119.0](https://github.com/renatoaug/platjourney/compare/v0.118.3...v0.119.0) (2026-11-30)

### Features

* **ai:** nexo asks what a vague question means instead of not knowing ([#273](https://github.com/renatoaug/platjourney/issues/273)) ([d474b27](https://github.com/renatoaug/platjourney/commit/d474b27d49e3f86b156a641ce6c1416920697082))

## [0.118.3](https://github.com/renatoaug/platjourney/compare/v0.118.2...v0.118.3) (2026-11-30)

### Bug Fixes

* **web:** the sign-in page is noindex, and a game names only the languages its guide is in ([#272](https://github.com/renatoaug/platjourney/issues/272)) ([afef6fa](https://github.com/renatoaug/platjourney/commit/afef6faf826528be499c25679d6d3b48c79676a9))

## [0.118.2](https://github.com/renatoaug/platjourney/compare/v0.118.1...v0.118.2) (2026-11-30)

### Bug Fixes

* **ai:** a trophy's minutes are the median span, and the building stages match a route's real time ([#271](https://github.com/renatoaug/platjourney/issues/271)) ([7fd0dd1](https://github.com/renatoaug/platjourney/commit/7fd0dd1d34199faa9ce464da0b62eba7205b2527))

## [0.118.1](https://github.com/renatoaug/platjourney/compare/v0.118.0...v0.118.1) (2026-11-30)

## [0.118.0](https://github.com/renatoaug/platjourney/compare/v0.117.0...v0.118.0) (2026-11-30)

### Features

* **db:** the guide in each language, guide_pt beside guide_en ([#250](https://github.com/renatoaug/platjourney/issues/250)) ([fbca81b](https://github.com/renatoaug/platjourney/commit/fbca81b367729f88449c3d8c2be5543d153a66ca))

## [0.117.0](https://github.com/renatoaug/platjourney/compare/v0.116.1...v0.117.0) (2026-11-30)

### Features

* **ai:** session plans and what-now answers from each trophy's odds ([#269](https://github.com/renatoaug/platjourney/issues/269)) ([3f40183](https://github.com/renatoaug/platjourney/commit/3f40183a0be2debe0d48a7cb282c4d44159c02c5))

## [0.116.1](https://github.com/renatoaug/platjourney/compare/v0.116.0...v0.116.1) (2026-11-30)

## [0.116.0](https://github.com/renatoaug/platjourney/compare/v0.115.0...v0.116.0) (2026-11-30)

### Features

* **web:** swipe the journey's road and trophy card on a phone ([#267](https://github.com/renatoaug/platjourney/issues/267)) ([b37903d](https://github.com/renatoaug/platjourney/commit/b37903d83f8c8a4759ba7d883a01ac1e4f186672))

## [0.115.0](https://github.com/renatoaug/platjourney/compare/v0.114.0...v0.115.0) (2026-11-30)

### Features

* **server:** notices go to the apps only, telegram is for talking to nexo ([#266](https://github.com/renatoaug/platjourney/issues/266)) ([cb8fd33](https://github.com/renatoaug/platjourney/commit/cb8fd332f31fb4822848c12db676ed3808ee91f4))

## [0.114.0](https://github.com/renatoaug/platjourney/compare/v0.113.1...v0.114.0) (2026-11-29)

### Features

* **ai:** the session plan follows the journey, promises a core and learns from players ([#265](https://github.com/renatoaug/platjourney/issues/265)) ([ff9bd14](https://github.com/renatoaug/platjourney/commit/ff9bd148f26cfa212b41378f1512ac82bfb5e1e9))

## [0.113.1](https://github.com/renatoaug/platjourney/compare/v0.113.0...v0.113.1) (2026-11-29)

### Bug Fixes

* **web:** the map panel sits above the tab bar in the iPhone app ([#264](https://github.com/renatoaug/platjourney/issues/264)) ([ee2a618](https://github.com/renatoaug/platjourney/commit/ee2a618c4ee39999e82e5edcaebeee7a45633d56))

## [0.113.0](https://github.com/renatoaug/platjourney/compare/v0.112.0...v0.113.0) (2026-11-29)

### Features

* **server:** trophy comments behind a switch, and a platinum notice that shares right away ([#263](https://github.com/renatoaug/platjourney/issues/263)) ([2cbe3f6](https://github.com/renatoaug/platjourney/commit/2cbe3f64fdc380c9c49f915429bda63b2072f430))

## [0.112.0](https://github.com/renatoaug/platjourney/compare/v0.111.0...v0.112.0) (2026-11-29)

### Features

* **web:** game map with grouped spots, a bottom panel filter and search suggestions ([#262](https://github.com/renatoaug/platjourney/issues/262)) ([4829911](https://github.com/renatoaug/platjourney/commit/4829911b77229bb8eba73d04aa81780fed82909c))

## [0.111.0](https://github.com/renatoaug/platjourney/compare/v0.110.6...v0.111.0) (2026-11-29)

### Features

* **web:** players comment under a trophy ([#261](https://github.com/renatoaug/platjourney/issues/261)) ([293bcfb](https://github.com/renatoaug/platjourney/commit/293bcfb6a9578f90ceb1290846364e9faf13d0e0))

## [0.110.6](https://github.com/renatoaug/platjourney/compare/v0.110.5...v0.110.6) (2026-11-29)

### Bug Fixes

* **ai:** a short follow-up keeps the chat topic over a notice and searches with the names the last answer gave ([#260](https://github.com/renatoaug/platjourney/issues/260)) ([12e283a](https://github.com/renatoaug/platjourney/commit/12e283a9d0bc095a55232c27513d8f557381a41c))

## [0.110.5](https://github.com/renatoaug/platjourney/compare/v0.110.4...v0.110.5) (2026-11-29)

### Bug Fixes

* **ai:** link the game map when the question is about a trophy it has spots for ([#259](https://github.com/renatoaug/platjourney/issues/259)) ([22cf60e](https://github.com/renatoaug/platjourney/commit/22cf60e639d595c282b6bdea298b8d30c5e7835e))

## [0.110.4](https://github.com/renatoaug/platjourney/compare/v0.110.3...v0.110.4) (2026-11-28)

### Bug Fixes

* **server:** only a request for a game goes to the next pick from the chat ([#258](https://github.com/renatoaug/platjourney/issues/258)) ([05aafc2](https://github.com/renatoaug/platjourney/commit/05aafc2c254903db3d87c5475c27d03d632fa35f))

## [0.110.3](https://github.com/renatoaug/platjourney/compare/v0.110.2...v0.110.3) (2026-11-28)

### Bug Fixes

* **web:** settings groups as wide as the other cards in skins without a frame ([#257](https://github.com/renatoaug/platjourney/issues/257)) ([38d6ea9](https://github.com/renatoaug/platjourney/commit/38d6ea9ee5d0dfd65c9127d17629a01d94c88e70))

## [0.110.2](https://github.com/renatoaug/platjourney/compare/v0.110.1...v0.110.2) (2026-11-28)

### Bug Fixes

* **ai:** a cut, refused or empty claude answer is a failed call ([#256](https://github.com/renatoaug/platjourney/issues/256)) ([f97dfae](https://github.com/renatoaug/platjourney/commit/f97dfaee2df3b2dcfda4117ed3a6c1ddf94fdf4a))

## [0.110.1](https://github.com/renatoaug/platjourney/compare/v0.110.0...v0.110.1) (2026-11-28)

### Bug Fixes

* **web:** the share row keeps the line above it in the settings ([#255](https://github.com/renatoaug/platjourney/issues/255)) ([d88893c](https://github.com/renatoaug/platjourney/commit/d88893c7819ff8834d2bc53cfe6968b55b24784f))

## [0.110.0](https://github.com/renatoaug/platjourney/compare/v0.109.1...v0.110.0) (2026-11-28)

### Features

* **web:** rate and share the app from the settings, and back asks before leaving android ([#254](https://github.com/renatoaug/platjourney/issues/254)) ([d5e682d](https://github.com/renatoaug/platjourney/commit/d5e682d5faaf0163c80fae8aa598c6a16c4b04b0))

## [0.109.1](https://github.com/renatoaug/platjourney/compare/v0.109.0...v0.109.1) (2026-11-27)

### Bug Fixes

* **server:** a game's map opens without an account ([#253](https://github.com/renatoaug/platjourney/issues/253)) ([7b236ee](https://github.com/renatoaug/platjourney/commit/7b236ee58ff9410915feacfa3557767333904cef))

## [0.109.0](https://github.com/renatoaug/platjourney/compare/v0.108.2...v0.109.0) (2026-11-27)

### Features

* **ai:** anthropic as a model provider ([#252](https://github.com/renatoaug/platjourney/issues/252)) ([e07b24a](https://github.com/renatoaug/platjourney/commit/e07b24af56e19af0724998426daf46c90bd0f032))

## [0.108.2](https://github.com/renatoaug/platjourney/compare/v0.108.1...v0.108.2) (2026-11-27)

### Bug Fixes

* **web:** no stray pin from the previous filter on a game's map ([#251](https://github.com/renatoaug/platjourney/issues/251)) ([e00ea16](https://github.com/renatoaug/platjourney/commit/e00ea16b056c36fb78ab868aee9e46b34d385007))

## [0.108.1](https://github.com/renatoaug/platjourney/compare/v0.108.0...v0.108.1) (2026-11-27)

### Bug Fixes

* **web:** the map row counts its spots and nexo's map link always shows ([#249](https://github.com/renatoaug/platjourney/issues/249)) ([bf57cd0](https://github.com/renatoaug/platjourney/commit/bf57cd065ad664e6c368aa3f2881845c40cb345c))

## [0.108.0](https://github.com/renatoaug/platjourney/compare/v0.107.1...v0.108.0) (2026-11-27)

### Features

* **web:** interactive game maps with the trophy collectibles ([#248](https://github.com/renatoaug/platjourney/issues/248)) ([448663d](https://github.com/renatoaug/platjourney/commit/448663d6b3b7dd592335b697c059f530b9c61c65))

## [0.107.1](https://github.com/renatoaug/platjourney/compare/v0.107.0...v0.107.1) (2026-11-26)

### Bug Fixes

* **ai:** nexo knows what each recent trophy asked and matches English focus to the guide ([#247](https://github.com/renatoaug/platjourney/issues/247)) ([ca3d567](https://github.com/renatoaug/platjourney/commit/ca3d567b8bef61092c1f52742ec964a2b48cc241))

## [0.107.0](https://github.com/renatoaug/platjourney/compare/v0.106.0...v0.107.0) (2026-11-26)

### Features

* **guides:** an English version of each guide for English readers ([#246](https://github.com/renatoaug/platjourney/issues/246)) ([645f6ac](https://github.com/renatoaug/platjourney/commit/645f6acdb6146158b7dd2d357f9db885d7a7a240))

## [0.106.0](https://github.com/renatoaug/platjourney/compare/v0.105.0...v0.106.0) (2026-11-26)

### Features

* **ai:** session plans and recommendations in the player's language ([#245](https://github.com/renatoaug/platjourney/issues/245)) ([5b647ca](https://github.com/renatoaug/platjourney/commit/5b647caaf5083326820e8772785635fc41debcad))

## [0.105.0](https://github.com/renatoaug/platjourney/compare/v0.104.1...v0.105.0) (2026-11-26)

### Features

* **web:** each language has its own address for public pages ([#244](https://github.com/renatoaug/platjourney/issues/244)) ([2d211dc](https://github.com/renatoaug/platjourney/commit/2d211dc8fb935d5b8be537f4caefc446941bd6ab))

## [0.104.1](https://github.com/renatoaug/platjourney/compare/v0.104.0...v0.104.1) (2026-11-26)

### Bug Fixes

* **db:** the guide notice kind is allowed in tips and notifications ([#243](https://github.com/renatoaug/platjourney/issues/243)) ([9f1311a](https://github.com/renatoaug/platjourney/commit/9f1311a9a02b469cd5732f1b8be28bfded4c7ee2))

## [0.104.0](https://github.com/renatoaug/platjourney/compare/v0.103.3...v0.104.0) (2026-11-26)

### Features

* **server:** a notice that a game the player opened without a guide now has one ([#242](https://github.com/renatoaug/platjourney/issues/242)) ([fd30cfe](https://github.com/renatoaug/platjourney/commit/fd30cfea6e5e1cc04491b0369a70625c4b7a83b3))

## [0.103.3](https://github.com/renatoaug/platjourney/compare/v0.103.2...v0.103.3) (2026-11-25)

### Bug Fixes

* **server:** every new account gets a first notice for the game it is playing ([#241](https://github.com/renatoaug/platjourney/issues/241)) ([71ecb15](https://github.com/renatoaug/platjourney/commit/71ecb15e248fe8f83fb07ed450e2c6252cff5eb3))

## [0.103.2](https://github.com/renatoaug/platjourney/compare/v0.103.1...v0.103.2) (2026-11-25)

### Bug Fixes

* **server:** a new account's first notice counts its trophies instead of celebrating them ([#240](https://github.com/renatoaug/platjourney/issues/240)) ([ed93940](https://github.com/renatoaug/platjourney/commit/ed93940dc00fe8f695be6f56092868109e2c1f59))

## [0.103.1](https://github.com/renatoaug/platjourney/compare/v0.103.0...v0.103.1) (2026-11-25)

### Bug Fixes

* **web:** bold trophy names that carry asterisks of their own ([#239](https://github.com/renatoaug/platjourney/issues/239)) ([a7a3195](https://github.com/renatoaug/platjourney/commit/a7a3195f56112207be10916aee42775267ec9c47))

## [0.103.0](https://github.com/renatoaug/platjourney/compare/v0.102.0...v0.103.0) (2026-11-24)

### Features

* **web:** the session plan in sight while it is on ([#238](https://github.com/renatoaug/platjourney/issues/238)) ([668066b](https://github.com/renatoaug/platjourney/commit/668066be20ed89f96bc19890be5795073e5d3b98))

## [0.102.0](https://github.com/renatoaug/platjourney/compare/v0.101.3...v0.102.0) (2026-11-24)

### Features

* **web:** pizza and burger buddies ([#237](https://github.com/renatoaug/platjourney/issues/237)) ([06e537e](https://github.com/renatoaug/platjourney/commit/06e537e37b4d43c9f350e6b05d73544eb1351e18))

## [0.101.3](https://github.com/renatoaug/platjourney/compare/v0.101.2...v0.101.3) (2026-11-24)

### Bug Fixes

* **web:** the notices bar over the floating buddy ([#236](https://github.com/renatoaug/platjourney/issues/236)) ([8de9fd1](https://github.com/renatoaug/platjourney/commit/8de9fd1db925c1288ce81c1935150eae7182c57d))

## [0.101.2](https://github.com/renatoaug/platjourney/compare/v0.101.1...v0.101.2) (2026-11-24)

### Bug Fixes

* **mobile:** the Android app keeps the sign-in when swiped away ([#235](https://github.com/renatoaug/platjourney/issues/235)) ([a74ba61](https://github.com/renatoaug/platjourney/commit/a74ba61196ecc2adc228a5230b9f3a28a6266d66))

## [0.101.1](https://github.com/renatoaug/platjourney/compare/v0.101.0...v0.101.1) (2026-11-24)

## [0.101.0](https://github.com/renatoaug/platjourney/compare/v0.100.0...v0.101.0) (2026-11-24)

### Features

* **mobile:** the Android loading screen drawn by the app itself, with the player's buddy ([#233](https://github.com/renatoaug/platjourney/issues/233)) ([04b47fb](https://github.com/renatoaug/platjourney/commit/04b47fb315cb4bedcfaa01f933ca86a03399e8da))

## [0.100.0](https://github.com/renatoaug/platjourney/compare/v0.99.0...v0.100.0) (2026-11-24)

### Features

* **mobile:** the loading screen drawn by the app itself, with the player's buddy ([#232](https://github.com/renatoaug/platjourney/issues/232)) ([4969464](https://github.com/renatoaug/platjourney/commit/4969464e3fcd6f16b9b87dd2ba3156d6dfc41b75))

## [0.99.0](https://github.com/renatoaug/platjourney/compare/v0.98.0...v0.99.0) (2026-11-24)

### Features

* **web:** a buddy of the player's choice, named as they like ([#231](https://github.com/renatoaug/platjourney/issues/231)) ([e7eca4b](https://github.com/renatoaug/platjourney/commit/e7eca4b63b49c307aca37a5528f6b2495aedc462))

## [0.98.0](https://github.com/renatoaug/platjourney/compare/v0.97.0...v0.98.0) (2026-11-23)

### Features

* **server:** a guide's page carries its text and its place for readers without the app ([#230](https://github.com/renatoaug/platjourney/issues/230)) ([94c7089](https://github.com/renatoaug/platjourney/commit/94c70897b4c37656305da022de856ea811b7c934))

## [0.97.0](https://github.com/renatoaug/platjourney/compare/v0.96.4...v0.97.0) (2026-11-23)

### Features

* **server:** one address per guide, named as canonical ([#229](https://github.com/renatoaug/platjourney/issues/229)) ([7c99db9](https://github.com/renatoaug/platjourney/commit/7c99db9989b9e631c1d04de397a10ef9fea27277))

## [0.96.4](https://github.com/renatoaug/platjourney/compare/v0.96.3...v0.96.4) (2026-11-23)

### Performance Improvements

* **web:** smoother scrolling on phones, the skins stop repainting the screen ([#228](https://github.com/renatoaug/platjourney/issues/228)) ([7e24b02](https://github.com/renatoaug/platjourney/commit/7e24b020a4d2ff23354ecf231c09941aa7930f63))

## [0.96.3](https://github.com/renatoaug/platjourney/compare/v0.96.2...v0.96.3) (2026-11-23)

### Performance Improvements

* **server:** build the month and year rankings when the server starts ([#227](https://github.com/renatoaug/platjourney/issues/227)) ([1af8fc6](https://github.com/renatoaug/platjourney/commit/1af8fc654595b2956c959eb1d5ed4a90476bc982))

## [0.96.2](https://github.com/renatoaug/platjourney/compare/v0.96.1...v0.96.2) (2026-11-23)

### Performance Improvements

* **server:** the community opens at once, from a copy kept while a fresh one is built ([#226](https://github.com/renatoaug/platjourney/issues/226)) ([8160e7a](https://github.com/renatoaug/platjourney/commit/8160e7a9b9913339fec7ec5a31404cae03cfd79d))

## [0.96.1](https://github.com/renatoaug/platjourney/compare/v0.96.0...v0.96.1) (2026-11-23)

### Bug Fixes

* **web:** feedback round on the notices bar, bottom bar, rankings, medals and profiles ([#225](https://github.com/renatoaug/platjourney/issues/225)) ([a2115ec](https://github.com/renatoaug/platjourney/commit/a2115ec196a1f5ebf422cba419f9950542e36ecb))

## [0.96.0](https://github.com/renatoaug/platjourney/compare/v0.95.2...v0.96.0) (2026-11-23)

### Features

* **web:** nexo calls attention to answers left while away, and searches before saying it does not know ([#224](https://github.com/renatoaug/platjourney/issues/224)) ([95e7369](https://github.com/renatoaug/platjourney/commit/95e7369133890019a010d377cd7359c8e50fab8f))

## [0.95.2](https://github.com/renatoaug/platjourney/compare/v0.95.1...v0.95.2) (2026-11-23)

### Bug Fixes

* **server:** session notice only for players reached outside the app, every two days at most ([#223](https://github.com/renatoaug/platjourney/issues/223)) ([c4b34be](https://github.com/renatoaug/platjourney/commit/c4b34be3b29a237357f0621c1efec7533e543864))

## [0.95.1](https://github.com/renatoaug/platjourney/compare/v0.95.0...v0.95.1) (2026-11-22)

### Bug Fixes

* **ai:** nexo keeps the starting tips for how to start and does not mark gender ([#222](https://github.com/renatoaug/platjourney/issues/222)) ([376e90f](https://github.com/renatoaug/platjourney/commit/376e90ff8e67a7097f42c5b5a0265a3ada237285))

## [0.95.0](https://github.com/renatoaug/platjourney/compare/v0.94.0...v0.95.0) (2026-11-22)

### Features

* **web:** the notices bar also asks in platjourney installed from the browser ([#221](https://github.com/renatoaug/platjourney/issues/221)) ([33adda2](https://github.com/renatoaug/platjourney/commit/33adda278f75032350933daf37f3311b304486f2))

## [0.94.0](https://github.com/renatoaug/platjourney/compare/v0.93.0...v0.94.0) (2026-11-22)

### Features

* **web:** ready questions for a trophy in the chat and the journey, and no trophy card in the chat ([#220](https://github.com/renatoaug/platjourney/issues/220)) ([65f4d0c](https://github.com/renatoaug/platjourney/commit/65f4d0c776479f6b900ba6e70b0c951e0755d77d))

## [0.93.0](https://github.com/renatoaug/platjourney/compare/v0.92.0...v0.93.0) (2026-11-21)

### Features

* **web:** the notices invitation is a bar at the bottom and asks again over a missed trophy ([#219](https://github.com/renatoaug/platjourney/issues/219)) ([15e69fb](https://github.com/renatoaug/platjourney/commit/15e69fb8f7d2e71313dc8d7ea88c2012ab4855b2))

## [0.92.0](https://github.com/renatoaug/platjourney/compare/v0.91.3...v0.92.0) (2026-11-21)

### Features

* **web:** the native app asks once to turn on nexo's notices ([#218](https://github.com/renatoaug/platjourney/issues/218)) ([7fba94c](https://github.com/renatoaug/platjourney/commit/7fba94cab7fc017bb017fa3583362ac111c817ab))

## [0.91.3](https://github.com/renatoaug/platjourney/compare/v0.91.2...v0.91.3) (2026-11-21)

### Bug Fixes

* quieter session notices, nexo in the player's language and a clearer page for visitors ([#217](https://github.com/renatoaug/platjourney/issues/217)) ([1357c86](https://github.com/renatoaug/platjourney/commit/1357c86ad3399c8eb3c857a55be10bdec74c150b))

## [0.91.2](https://github.com/renatoaug/platjourney/compare/v0.91.1...v0.91.2) (2026-11-21)

### Bug Fixes

* **web:** a story trophy's line sits above what to do after it ([#216](https://github.com/renatoaug/platjourney/issues/216)) ([9300689](https://github.com/renatoaug/platjourney/commit/93006894414ee219f106a5b0c76c1d3d32e2a9f6))

## [0.91.1](https://github.com/renatoaug/platjourney/compare/v0.91.0...v0.91.1) (2026-11-21)

### Bug Fixes

* **web:** the tips after a story trophy say they come after it ([#215](https://github.com/renatoaug/platjourney/issues/215)) ([2052c61](https://github.com/renatoaug/platjourney/commit/2052c618936fb5350f5e3d0e1f2f4352b7e7479e))

## [0.91.0](https://github.com/renatoaug/platjourney/compare/v0.90.1...v0.91.0) (2026-11-20)

### Features

* **web:** without an account a game opens on the guide and the journey shows blurred ([#214](https://github.com/renatoaug/platjourney/issues/214)) ([1fc68fd](https://github.com/renatoaug/platjourney/commit/1fc68fd4b0fdb340ece4929e70be514055e03a70))

## [0.90.1](https://github.com/renatoaug/platjourney/compare/v0.90.0...v0.90.1) (2026-11-20)

### Bug Fixes

* **db:** notifications accept the answer and platinum kinds ([#213](https://github.com/renatoaug/platjourney/issues/213)) ([bdd8d88](https://github.com/renatoaug/platjourney/commit/bdd8d88a1ed758de7f4d03e32ad89bb7103fe574))

## [0.90.0](https://github.com/renatoaug/platjourney/compare/v0.89.0...v0.90.0) (2026-11-20)

### Features

* **ai:** a question the guide cannot answer searches the web first ([#212](https://github.com/renatoaug/platjourney/issues/212)) ([36350ca](https://github.com/renatoaug/platjourney/commit/36350caeccbf83fef30c2515e90ae40a8eb32fb9))

## [0.89.0](https://github.com/renatoaug/platjourney/compare/v0.88.0...v0.89.0) (2026-11-20)

### Features

* **web:** the default look is the new identity ([#211](https://github.com/renatoaug/platjourney/issues/211)) ([ff7f11c](https://github.com/renatoaug/platjourney/commit/ff7f11c3eb44e3f26c18dcd09dc926ba2722b316))

## [0.88.0](https://github.com/renatoaug/platjourney/compare/v0.87.0...v0.88.0) (2026-11-20)

### Features

* **web:** large-screen layouts for the game page, guides, goals and community ([#210](https://github.com/renatoaug/platjourney/issues/210)) ([9abaee3](https://github.com/renatoaug/platjourney/commit/9abaee3358b34f51bc5daf5397e89c2263792f41))

## [0.87.0](https://github.com/renatoaug/platjourney/compare/v0.86.0...v0.87.0) (2026-11-19)

### Features

* **web:** the app opens without an account ([#209](https://github.com/renatoaug/platjourney/issues/209)) ([1ccbd04](https://github.com/renatoaug/platjourney/commit/1ccbd046aff4e06fd5f62ca1611c0a48cc50e3e0))

## [0.86.0](https://github.com/renatoaug/platjourney/compare/v0.85.2...v0.86.0) (2026-11-18)

### Features

* **web:** skins that move, a christmas skin and a light on game cards ([#208](https://github.com/renatoaug/platjourney/issues/208)) ([07c34d8](https://github.com/renatoaug/platjourney/commit/07c34d89297dbb56aebe4ddf943f4f97b7df23b5))

## [0.85.2](https://github.com/renatoaug/platjourney/compare/v0.85.1...v0.85.2) (2026-11-18)

## [0.85.1](https://github.com/renatoaug/platjourney/compare/v0.85.0...v0.85.1) (2026-11-18)

### Bug Fixes

* **web:** build shared links from the app's configured address ([#206](https://github.com/renatoaug/platjourney/issues/206)) ([6632951](https://github.com/renatoaug/platjourney/commit/6632951da8920ead065dc84beef6a5ad9fd46ad1))

## [0.85.0](https://github.com/renatoaug/platjourney/compare/v0.84.0...v0.85.0) (2026-11-18)

### Features

* **web:** share platinums as ready images ([#205](https://github.com/renatoaug/platjourney/issues/205)) ([49eb9b2](https://github.com/renatoaug/platjourney/commit/49eb9b22172fceab12905f5641a2156f3835dfcb))

## [0.84.0](https://github.com/renatoaug/platjourney/compare/v0.83.2...v0.84.0) (2026-11-18)

### Features

* **web:** vice city skin ([#204](https://github.com/renatoaug/platjourney/issues/204)) ([193d170](https://github.com/renatoaug/platjourney/commit/193d170fcdf5e3e0e3e2d7baf96d73156df1bd70))

## [0.83.2](https://github.com/renatoaug/platjourney/compare/v0.83.1...v0.83.2) (2026-11-17)

### Bug Fixes

* **server:** no session notice that repeats the last one, and no tip that repeats the trophy ([#203](https://github.com/renatoaug/platjourney/issues/203)) ([285cacb](https://github.com/renatoaug/platjourney/commit/285cacb8d822ba782bce9bef30995a6924625f8f))

## [0.83.1](https://github.com/renatoaug/platjourney/compare/v0.83.0...v0.83.1) (2026-11-17)

### Bug Fixes

* **web:** a player's picture opens their profile, and the community comes back without a flash ([#202](https://github.com/renatoaug/platjourney/issues/202)) ([8d71db7](https://github.com/renatoaug/platjourney/commit/8d71db7fd71f0438bb20701de118e25795c81370))

## [0.83.0](https://github.com/renatoaug/platjourney/compare/v0.82.0...v0.83.0) (2026-11-17)

### Features

* **web:** the community, with a feed, reactions, rankings and public profiles ([#201](https://github.com/renatoaug/platjourney/issues/201)) ([6b4e8c3](https://github.com/renatoaug/platjourney/commit/6b4e8c307992e9c1bee68b104eef22902f0419b3))

## [0.82.0](https://github.com/renatoaug/platjourney/compare/v0.81.4...v0.82.0) (2026-11-17)

### Features

* **web:** what the trophy asks beside the trophy a tip is for ([#200](https://github.com/renatoaug/platjourney/issues/200)) ([8487ce9](https://github.com/renatoaug/platjourney/commit/8487ce9257d986c6cf4d75b3a8cd677339e07023))

## [0.81.4](https://github.com/renatoaug/platjourney/compare/v0.81.3...v0.81.4) (2026-11-17)

### Bug Fixes

* **web:** a route tip says which trophy it is for ([#199](https://github.com/renatoaug/platjourney/issues/199)) ([25a9921](https://github.com/renatoaug/platjourney/commit/25a992108d01a3c1b4dfe8e67e1fac816a66f86f))

## [0.81.3](https://github.com/renatoaug/platjourney/compare/v0.81.2...v0.81.3) (2026-11-16)

### Bug Fixes

* **web:** game backdrops on an older android webview ([#198](https://github.com/renatoaug/platjourney/issues/198)) ([cd5a2fb](https://github.com/renatoaug/platjourney/commit/cd5a2fb1df6f56907b329997df994b60bc4eb7a5))

## [0.81.2](https://github.com/renatoaug/platjourney/compare/v0.81.1...v0.81.2) (2026-11-16)

### Bug Fixes

* **web:** layouts and colors on an older android webview ([#197](https://github.com/renatoaug/platjourney/issues/197)) ([9ede4ff](https://github.com/renatoaug/platjourney/commit/9ede4ff56b31f074a6de34fb0aff21a2dadb9dd5))

## [0.81.1](https://github.com/renatoaug/platjourney/compare/v0.81.0...v0.81.1) (2026-11-16)

### Bug Fixes

* **web:** the android app on an older webview, and its icon ([#196](https://github.com/renatoaug/platjourney/issues/196)) ([90e8a43](https://github.com/renatoaug/platjourney/commit/90e8a4384110a7dd547e70b350134969f603fec7))

## [0.81.0](https://github.com/renatoaug/platjourney/compare/v0.80.1...v0.81.0) (2026-11-16)

### Features

* **server:** push to the android app through firebase ([#195](https://github.com/renatoaug/platjourney/issues/195)) ([9486087](https://github.com/renatoaug/platjourney/commit/9486087d9ea8835d4b507bb37350cf401df241fe))

## [0.80.1](https://github.com/renatoaug/platjourney/compare/v0.80.0...v0.80.1) (2026-11-16)

### Bug Fixes

* **web:** a catalog game's trophy tiers count from zero ([#194](https://github.com/renatoaug/platjourney/issues/194)) ([cd177bb](https://github.com/renatoaug/platjourney/commit/cd177bba6e2e636501f2f71bb36133d810c9e3bf))

## [0.80.0](https://github.com/renatoaug/platjourney/compare/v0.79.0...v0.80.0) (2026-11-15)

### Features

* **web:** invite players to turn on Nexo's notices on Home and in the bell ([#193](https://github.com/renatoaug/platjourney/issues/193)) ([bc26f4c](https://github.com/renatoaug/platjourney/commit/bc26f4c16116c382e78fc02ee91c235f70385cef))

## [0.79.0](https://github.com/renatoaug/platjourney/compare/v0.78.0...v0.79.0) (2026-11-15)

### Features

* **ai:** nexo answers "what now" with something quick, and its answers lead to the journey ([#192](https://github.com/renatoaug/platjourney/issues/192)) ([64e644c](https://github.com/renatoaug/platjourney/commit/64e644c5fb2c69b37bca28135e8a45b7780fbd47))

## [0.78.0](https://github.com/renatoaug/platjourney/compare/v0.77.1...v0.78.0) (2026-11-15)

### Features

* **web:** new brand mark, an easier way to the settings and one way for screens to arrive ([#191](https://github.com/renatoaug/platjourney/issues/191)) ([1fa6933](https://github.com/renatoaug/platjourney/commit/1fa69338aba419421e611a3032ab0b9f832b99fe))

## [0.77.1](https://github.com/renatoaug/platjourney/compare/v0.77.0...v0.77.1) (2026-11-15)

### Bug Fixes

* **mobile:** declare portuguese and english in the ios app ([#190](https://github.com/renatoaug/platjourney/issues/190)) ([2dda1c6](https://github.com/renatoaug/platjourney/commit/2dda1c6f26b224f63acd07b049119d684552476c))

## [0.77.0](https://github.com/renatoaug/platjourney/compare/v0.76.0...v0.77.0) (2026-11-15)

### Features

* **web:** new trophy art across the app ([#189](https://github.com/renatoaug/platjourney/issues/189)) ([1bef442](https://github.com/renatoaug/platjourney/commit/1bef442c54519bbadf0157f862ca9027ae4d12bc))

## [0.76.0](https://github.com/renatoaug/platjourney/compare/v0.75.4...v0.76.0) (2026-11-15)

### Features

* **web:** app skins, starting with neon and pixel ([#188](https://github.com/renatoaug/platjourney/issues/188)) ([a449dbf](https://github.com/renatoaug/platjourney/commit/a449dbf4df385f435d4afe89d771d3c264252e3b))

## [0.75.4](https://github.com/renatoaug/platjourney/compare/v0.75.3...v0.75.4) (2026-11-13)

### Bug Fixes

* **server:** nexo notices in the player's language with the journey's next trophy ([#187](https://github.com/renatoaug/platjourney/issues/187)) ([f427a4d](https://github.com/renatoaug/platjourney/commit/f427a4da8d74fb8864b791c9f0d978f7df633284))

## [0.75.3](https://github.com/renatoaug/platjourney/compare/v0.75.2...v0.75.3) (2026-11-13)

### Bug Fixes

* **web:** tablet fixes from the ipad app ([#186](https://github.com/renatoaug/platjourney/issues/186)) ([09226a9](https://github.com/renatoaug/platjourney/commit/09226a953fe0fd54ca5837b4670d66f6324aa968))

## [0.75.2](https://github.com/renatoaug/platjourney/compare/v0.75.1...v0.75.2) (2026-11-13)

### Bug Fixes

* **ios:** declare that the app uses no non-exempt encryption ([#185](https://github.com/renatoaug/platjourney/issues/185)) ([e470791](https://github.com/renatoaug/platjourney/commit/e4707918418430485e950531ca99da9c34cb44cd))

## [0.75.1](https://github.com/renatoaug/platjourney/compare/v0.75.0...v0.75.1) (2026-11-13)

### Bug Fixes

* **web:** settings fit the room beside the sidebar on an ipad ([#184](https://github.com/renatoaug/platjourney/issues/184)) ([72eefdb](https://github.com/renatoaug/platjourney/commit/72eefdbcb88841beec44387ba161c664bb510082))

## [0.75.0](https://github.com/renatoaug/platjourney/compare/v0.74.0...v0.75.0) (2026-11-13)

### Features

* **web:** new app icon and logo ([#183](https://github.com/renatoaug/platjourney/issues/183)) ([0a7e905](https://github.com/renatoaug/platjourney/commit/0a7e905e40ca4223192b23b98e637e9ab6730252))

## [0.74.0](https://github.com/renatoaug/platjourney/compare/v0.73.0...v0.74.0) (2026-11-13)

### Features

* **web:** red accent color and the app version in settings ([#182](https://github.com/renatoaug/platjourney/issues/182)) ([575cb57](https://github.com/renatoaug/platjourney/commit/575cb57ae1c6abc477f8cfad5c04119a576eeb42))

## [0.73.0](https://github.com/renatoaug/platjourney/compare/v0.72.5...v0.73.0) (2026-11-12)

### Features

* **web:** let players pick the app's accent color ([#181](https://github.com/renatoaug/platjourney/issues/181)) ([4f5f29b](https://github.com/renatoaug/platjourney/commit/4f5f29bd84d1e311b03cff4f7b80cf88a08cd9ed))

## [0.72.5](https://github.com/renatoaug/platjourney/compare/v0.72.4...v0.72.5) (2026-11-12)

### Bug Fixes

* **web:** a held Nexo stays under the finger and shows it is held ([#180](https://github.com/renatoaug/platjourney/issues/180)) ([0bf79c1](https://github.com/renatoaug/platjourney/commit/0bf79c14223d759ad76e9c85e3923429848f3bab))

## [0.72.4](https://github.com/renatoaug/platjourney/compare/v0.72.3...v0.72.4) (2026-11-12)

### Bug Fixes

* **web:** keep the page still while Nexo is dragged ([#179](https://github.com/renatoaug/platjourney/issues/179)) ([d840149](https://github.com/renatoaug/platjourney/commit/d840149c3af72ce774b4871bdd912662d88764df))

## [0.72.3](https://github.com/renatoaug/platjourney/compare/v0.72.2...v0.72.3) (2026-11-12)

### Bug Fixes

* **web:** Nexo stops at the bottom bar and each demo lock says so ([#178](https://github.com/renatoaug/platjourney/issues/178)) ([3aeb196](https://github.com/renatoaug/platjourney/commit/3aeb19623f035beb2c1d13c525ed11c6ca662502))

## [0.72.2](https://github.com/renatoaug/platjourney/compare/v0.72.1...v0.72.2) (2026-11-12)

### Bug Fixes

* **web:** touch fixes for the phone app ([#177](https://github.com/renatoaug/platjourney/issues/177)) ([7f1b43b](https://github.com/renatoaug/platjourney/commit/7f1b43beea7f9349c00b78310b983936825aaaf4))

## [0.72.1](https://github.com/renatoaug/platjourney/compare/v0.72.0...v0.72.1) (2026-11-12)

### Bug Fixes

* **server:** serve the trophy art as webp ([#176](https://github.com/renatoaug/platjourney/issues/176)) ([4ba7b99](https://github.com/renatoaug/platjourney/commit/4ba7b994e507da70d2742b9cc8d473f23cd7ba5f))

## [0.72.0](https://github.com/renatoaug/platjourney/compare/v0.71.1...v0.72.0) (2026-11-12)

### Features

* **web:** game page at a glance, trophy art, floating nexo and grouped settings ([#175](https://github.com/renatoaug/platjourney/issues/175)) ([f8dd5a6](https://github.com/renatoaug/platjourney/commit/f8dd5a64ec98e4a2c2fe2a242855f4f7cfa1185c))

## [0.71.1](https://github.com/renatoaug/platjourney/compare/v0.71.0...v0.71.1) (2026-11-11)

### Bug Fixes

* **web:** one-line page name in the topbar on phones ([#173](https://github.com/renatoaug/platjourney/issues/173)) ([303a585](https://github.com/renatoaug/platjourney/commit/303a585e7b3fb9c730da986596d16cf4071ea215))

## [0.71.0](https://github.com/renatoaug/platjourney/compare/v0.70.0...v0.71.0) (2026-11-11)

### Features

* **web:** a wider trophy panel, the PSN counter as a bar and the Nexo's web pages kept ([#172](https://github.com/renatoaug/platjourney/issues/172)) ([3e49b96](https://github.com/renatoaug/platjourney/commit/3e49b9610901b45f75598400686360f7f74d2a16))

## [0.70.0](https://github.com/renatoaug/platjourney/compare/v0.69.0...v0.70.0) (2026-11-10)

### Features

* **web:** list the game by chapter and index a collection's pieces ([#171](https://github.com/renatoaug/platjourney/issues/171)) ([f76ad21](https://github.com/renatoaug/platjourney/commit/f76ad21af7fb3d0585299f98dc72dbb5a7073067))

## [0.69.0](https://github.com/renatoaug/platjourney/compare/v0.68.0...v0.69.0) (2026-11-10)

### Features

* **web:** let a tip's intro be followed by numbered steps ([#170](https://github.com/renatoaug/platjourney/issues/170)) ([d13d109](https://github.com/renatoaug/platjourney/commit/d13d1094bd73263ee6d757727fe44137604e4def))

## [0.68.0](https://github.com/renatoaug/platjourney/compare/v0.67.1...v0.68.0) (2026-11-10)

### Features

* **web:** one color on the route, ask the Nexo beside a tip and the store deal on its button ([#169](https://github.com/renatoaug/platjourney/issues/169)) ([113f014](https://github.com/renatoaug/platjourney/commit/113f01400c7c3f73eb3a68cd452213739e2d8ff6))

## [0.67.1](https://github.com/renatoaug/platjourney/compare/v0.67.0...v0.67.1) (2026-11-10)

### Bug Fixes

* **web:** show the online note only when a trophy has no tip ([#168](https://github.com/renatoaug/platjourney/issues/168)) ([b9938ff](https://github.com/renatoaug/platjourney/commit/b9938ffd7edd6ebd8f9296fc38ce4b44b6e2837a))

## [0.67.0](https://github.com/renatoaug/platjourney/compare/v0.66.1...v0.67.0) (2026-11-10)

### Features

* **web:** open a trophy tip with its intro set apart ([#167](https://github.com/renatoaug/platjourney/issues/167)) ([d986cf4](https://github.com/renatoaug/platjourney/commit/d986cf4a3e74830872bf1e2334e20f88bcffe736))

## [0.66.1](https://github.com/renatoaug/platjourney/compare/v0.66.0...v0.66.1) (2026-11-10)

## [0.66.0](https://github.com/renatoaug/platjourney/compare/v0.65.0...v0.66.0) (2026-11-10)

### Features

* **ai:** estimate where trophies fall before players and follow games played in any order ([#165](https://github.com/renatoaug/platjourney/issues/165)) ([6af5117](https://github.com/renatoaug/platjourney/commit/6af51175e0a05f154ece946a52b96bc16f2894de))

## [0.65.0](https://github.com/renatoaug/platjourney/compare/v0.64.2...v0.65.0) (2026-11-10)

### Features

* **web:** order the journey by where trophies are earned, with clearer advice and inline icons ([#164](https://github.com/renatoaug/platjourney/issues/164)) ([5042d7b](https://github.com/renatoaug/platjourney/commit/5042d7b26e9882686d54e722b6b48051e5f01135))

## [0.64.2](https://github.com/renatoaug/platjourney/compare/v0.64.1...v0.64.2) (2026-11-09)

### Bug Fixes

* **ai:** answer natural trophies with where the story hands them over ([#163](https://github.com/renatoaug/platjourney/issues/163)) ([18acf3f](https://github.com/renatoaug/platjourney/commit/18acf3f840672963e5a084a53a9d54d724aec51c))

## [0.64.1](https://github.com/renatoaug/platjourney/compare/v0.64.0...v0.64.1) (2026-11-09)

### Bug Fixes

* **web:** load the route's trophy icons before they slide into view ([#162](https://github.com/renatoaug/platjourney/issues/162)) ([1662a16](https://github.com/renatoaug/platjourney/commit/1662a165450e6c9e49ce7c27de98a1b1227cccaa))

## [0.64.0](https://github.com/renatoaug/platjourney/compare/v0.63.0...v0.64.0) (2026-11-09)

### Features

* **web:** one hero for every game, with actions beside it on a wide screen ([#161](https://github.com/renatoaug/platjourney/issues/161)) ([2c952c2](https://github.com/renatoaug/platjourney/commit/2c952c2550cb1acfc4a5b05846657f844853d02c))

## [0.63.0](https://github.com/renatoaug/platjourney/compare/v0.62.0...v0.63.0) (2026-11-09)

### Features

* **server:** keep unlocks from every trophy list the server already fetches ([#160](https://github.com/renatoaug/platjourney/issues/160)) ([c57d32a](https://github.com/renatoaug/platjourney/commit/c57d32aa7779c564da96ca001cd2cb75579664fc))

## [0.62.0](https://github.com/renatoaug/platjourney/compare/v0.61.1...v0.62.0) (2026-11-09)

### Features

* **web:** number story trophies on the route like every stop ([#159](https://github.com/renatoaug/platjourney/issues/159)) ([b388164](https://github.com/renatoaug/platjourney/commit/b3881641179aeed71babd10fa15272db7f0aa4f3))

## [0.61.1](https://github.com/renatoaug/platjourney/compare/v0.61.0...v0.61.1) (2026-11-09)

### Bug Fixes

* **ci:** run the label and assignee workflows on pull_request ([#158](https://github.com/renatoaug/platjourney/issues/158)) ([3ecf0b6](https://github.com/renatoaug/platjourney/commit/3ecf0b6d73b130d8e1079cdb6fe19f53a8b4bee3))

## [0.61.0](https://github.com/renatoaug/platjourney/compare/v0.60.1...v0.61.0) (2026-11-09)

### Features

* **server:** work out where long trophies close from players' unlock times ([#157](https://github.com/renatoaug/platjourney/issues/157)) ([2c5819d](https://github.com/renatoaug/platjourney/commit/2c5819db28e874e17ed6f619350565975f2ebdd6))

## [0.60.1](https://github.com/renatoaug/platjourney/compare/v0.60.0...v0.60.1) (2026-11-09)

### Bug Fixes

* **web:** say where a long trophy starts and stop guessing where the player is ([#156](https://github.com/renatoaug/platjourney/issues/156)) ([f5682b8](https://github.com/renatoaug/platjourney/commit/f5682b8f2804b6a822039f88e722e250567c8cf9))

## [0.60.0](https://github.com/renatoaug/platjourney/compare/v0.59.0...v0.60.0) (2026-11-09)

### Features

* **web:** open the journey's guide on About too ([#155](https://github.com/renatoaug/platjourney/issues/155)) ([ca3299c](https://github.com/renatoaug/platjourney/commit/ca3299c0f95ab52370fc3dd6c8cdf735b1e50dcc))

## [0.59.0](https://github.com/renatoaug/platjourney/compare/v0.58.0...v0.59.0) (2026-11-09)

### Features

* **web:** open a game's page on its guide and mark open missables on the route ([#154](https://github.com/renatoaug/platjourney/issues/154)) ([4cd9707](https://github.com/renatoaug/platjourney/commit/4cd97072c3b0c01fd10af80081cac99dbe6318fb))

## [0.58.0](https://github.com/renatoaug/platjourney/compare/v0.57.0...v0.58.0) (2026-11-08)

### Features

* **web:** say what a trophy depends on when the guide has a graph ([#153](https://github.com/renatoaug/platjourney/issues/153)) ([1fe0d27](https://github.com/renatoaug/platjourney/commit/1fe0d27e6fd16a32b2d920e2d07565a59bd1894e))

## [0.57.0](https://github.com/renatoaug/platjourney/compare/v0.56.0...v0.57.0) (2026-11-08)

### Features

* **web:** place trophies along the game and suggest the nearest ahead ([#152](https://github.com/renatoaug/platjourney/issues/152)) ([7c2d16f](https://github.com/renatoaug/platjourney/commit/7c2d16ffd166b4c383efb0d1de6a29ae911c31ba))

## [0.56.0](https://github.com/renatoaug/platjourney/compare/v0.55.1...v0.56.0) (2026-11-08)

### Features

* **server:** suggest the next trophy in guide order or an almost full counter ([#151](https://github.com/renatoaug/platjourney/issues/151)) ([718c879](https://github.com/renatoaug/platjourney/commit/718c879c1ce517b33fa6ff06cdb484a2e5e193fa))

## [0.55.1](https://github.com/renatoaug/platjourney/compare/v0.55.0...v0.55.1) (2026-11-08)

### Bug Fixes

* **server:** follow trophy counters that move without a new trophy ([#150](https://github.com/renatoaug/platjourney/issues/150)) ([e3ebf8f](https://github.com/renatoaug/platjourney/commit/e3ebf8f4d6b08980fc278aa886607bfab80577c9))

## [0.55.0](https://github.com/renatoaug/platjourney/compare/v0.54.0...v0.55.0) (2026-11-07)

### Features

* **server:** let plugins shape a player's game views and follow each notice ([#149](https://github.com/renatoaug/platjourney/issues/149)) ([fe07b92](https://github.com/renatoaug/platjourney/commit/fe07b922b8ca9d3a5a2c92e360e4dbe79d29da78))

## [0.54.0](https://github.com/renatoaug/platjourney/compare/v0.53.0...v0.54.0) (2026-11-07)

### Features

* **server:** announce the first trophy and follow the game being played ([#148](https://github.com/renatoaug/platjourney/issues/148)) ([244743f](https://github.com/renatoaug/platjourney/commit/244743f4ddbb4ad210df7cd63dac062098347ce0))

## [0.53.0](https://github.com/renatoaug/platjourney/compare/v0.52.0...v0.53.0) (2026-11-06)

### Features

* **web:** bring players to nexo with ready questions and a reason to come back ([#146](https://github.com/renatoaug/platjourney/issues/146)) ([47f96b4](https://github.com/renatoaug/platjourney/commit/47f96b41c86dbb2608e1123e03d882b44a3f6178))

## [0.52.0](https://github.com/renatoaug/platjourney/compare/v0.51.0...v0.52.0) (2026-11-06)

### Features

* **ai:** give nexo the platinum counts and a prompt that admits gaps ([#144](https://github.com/renatoaug/platjourney/issues/144)) ([2f6f62a](https://github.com/renatoaug/platjourney/commit/2f6f62a4dc9a6cb36e8c155e0d9e60a591dd1f51))

## [0.51.0](https://github.com/renatoaug/platjourney/compare/v0.50.2...v0.51.0) (2026-11-06)

### Features

* **web:** name the game on the trophy journey for tip ratings ([#143](https://github.com/renatoaug/platjourney/issues/143)) ([13c1b35](https://github.com/renatoaug/platjourney/commit/13c1b353e7f5a2005d07e4886acfa96d9e6f4bc4))

## [0.50.2](https://github.com/renatoaug/platjourney/compare/v0.50.1...v0.50.2) (2026-11-06)

### Bug Fixes

* preserve ios storyboard bridge and launch background ([#142](https://github.com/renatoaug/platjourney/issues/142)) ([e0bbacf](https://github.com/renatoaug/platjourney/commit/e0bbacf9a47f1bbf1afa92a7202f4db3f7ef7e7e))

## [0.50.1](https://github.com/renatoaug/platjourney/compare/v0.50.0...v0.50.1) (2026-11-05)

### Bug Fixes

* **web:** keep only lasting trophies under along the way ([#141](https://github.com/renatoaug/platjourney/issues/141)) ([2ab743b](https://github.com/renatoaug/platjourney/commit/2ab743b8af5ffee63e8d227c5ca5ae882e7ada96))

## [0.50.0](https://github.com/renatoaug/platjourney/compare/v0.49.0...v0.50.0) (2026-11-05)

### Features

* **web:** ask why after a tip dislike ([#140](https://github.com/renatoaug/platjourney/issues/140)) ([15b1745](https://github.com/renatoaug/platjourney/commit/15b1745094f6f98cdc71cca8ddef017629eba441))

## [0.49.0](https://github.com/renatoaug/platjourney/compare/v0.48.1...v0.49.0) (2026-11-05)

### Features

* **web:** sort trophies into natural, hunt and grind on the journey ([#139](https://github.com/renatoaug/platjourney/issues/139)) ([5552262](https://github.com/renatoaug/platjourney/commit/555226254acc2c171ae0d31bde7729d200676675))

## [0.48.1](https://github.com/renatoaug/platjourney/compare/v0.48.0...v0.48.1) (2026-11-05)

### Bug Fixes

* **ai:** keep nexo's answers on point and the platinum last on the route ([#138](https://github.com/renatoaug/platjourney/issues/138)) ([849c23a](https://github.com/renatoaug/platjourney/commit/849c23af99c713c06b542c62c3bde4d4b825b3ec))

## [0.48.0](https://github.com/renatoaug/platjourney/compare/v0.47.2...v0.48.0) (2026-11-05)

### Features

* **web:** add a general conversation to nexo and simplify the game pages ([#137](https://github.com/renatoaug/platjourney/issues/137)) ([4e39c1b](https://github.com/renatoaug/platjourney/commit/4e39c1b9a0e91cd02932967b053567011654e203))

## [0.47.2](https://github.com/renatoaug/platjourney/compare/v0.47.1...v0.47.2) (2026-11-04)

### Bug Fixes

* **ai:** mark the player's message after the context ([#136](https://github.com/renatoaug/platjourney/issues/136)) ([df66761](https://github.com/renatoaug/platjourney/commit/df6676147f22067d6d68dcb022fa9c7668a0b113))

## [0.47.1](https://github.com/renatoaug/platjourney/compare/v0.47.0...v0.47.1) (2026-11-04)

### Bug Fixes

* **web:** stop repeating the phase goal on every journey trophy ([#134](https://github.com/renatoaug/platjourney/issues/134)) ([6d8558d](https://github.com/renatoaug/platjourney/commit/6d8558d033febd6bb46d4b15ff15ce181a97653c))

## [0.47.0](https://github.com/renatoaug/platjourney/compare/v0.46.0...v0.47.0) (2026-11-04)

### Features

* **server:** interactive mcp app views and cards in nexo answers ([#135](https://github.com/renatoaug/platjourney/issues/135)) ([6046104](https://github.com/renatoaug/platjourney/commit/60461049c4480d25db0daabf6b5df58cdea8a271))

## [0.46.0](https://github.com/renatoaug/platjourney/compare/v0.45.4...v0.46.0) (2026-11-04)

### Features

* **web:** add a trophy journey map built from the guide ([#133](https://github.com/renatoaug/platjourney/issues/133)) ([9a873d7](https://github.com/renatoaug/platjourney/commit/9a873d769b4b4843e6aa0d4d0b2be3dd9802c6f9))

## [0.45.4](https://github.com/renatoaug/platjourney/compare/v0.45.3...v0.45.4) (2026-11-03)

### Bug Fixes

* **web:** restore notification test toast styling ([#132](https://github.com/renatoaug/platjourney/issues/132)) ([622df7c](https://github.com/renatoaug/platjourney/commit/622df7c127c768064f3597abe14d01bb66daa11c))

## [0.45.3](https://github.com/renatoaug/platjourney/compare/v0.45.2...v0.45.3) (2026-11-03)

### Bug Fixes

* **web:** show foreground push alerts and clarify test feedback ([#131](https://github.com/renatoaug/platjourney/issues/131)) ([7b81aa8](https://github.com/renatoaug/platjourney/commit/7b81aa836e4312548fce152905b01920f3147c1a))

## [0.45.2](https://github.com/renatoaug/platjourney/compare/v0.45.1...v0.45.2) (2026-11-03)

### Bug Fixes

* **web:** recover ios push setup and delay splash handoff ([#130](https://github.com/renatoaug/platjourney/issues/130)) ([3e65320](https://github.com/renatoaug/platjourney/commit/3e65320eb554a93d41965839e6b810061285b021))

## [0.45.1](https://github.com/renatoaug/platjourney/compare/v0.45.0...v0.45.1) (2026-11-03)

### Bug Fixes

* **web:** refine guide discovery layouts and daily artwork ([#129](https://github.com/renatoaug/platjourney/issues/129)) ([4232c09](https://github.com/renatoaug/platjourney/commit/4232c094021121cd9fde3d1746f9ef7fd18c5d7a))

## [0.45.0](https://github.com/renatoaug/platjourney/compare/v0.44.3...v0.45.0) (2026-11-03)

### Features

* **web:** unify player journeys and contextual nexo navigation ([#128](https://github.com/renatoaug/platjourney/issues/128)) ([671c3ff](https://github.com/renatoaug/platjourney/commit/671c3ffb13da36b479fecd2f0fef6d99387d62e5))

## [0.44.3](https://github.com/renatoaug/platjourney/compare/v0.44.2...v0.44.3) (2026-11-01)

### Performance Improvements

* **server:** find peer platinums through indexes ([#127](https://github.com/renatoaug/platjourney/issues/127)) ([d939362](https://github.com/renatoaug/platjourney/commit/d93936241116000697d33c33a1493ff795923212))

## [0.44.2](https://github.com/renatoaug/platjourney/compare/v0.44.1...v0.44.2) (2026-11-01)

### Performance Improvements

* **server:** read list lookups and the home state through indexes ([#126](https://github.com/renatoaug/platjourney/issues/126)) ([fb96225](https://github.com/renatoaug/platjourney/commit/fb962256564a49110852621713a90cab7b66ce91))

## [0.44.1](https://github.com/renatoaug/platjourney/compare/v0.44.0...v0.44.1) (2026-11-01)

### Bug Fixes

* **server:** find a game by trophy list through its index ([#125](https://github.com/renatoaug/platjourney/issues/125)) ([11006db](https://github.com/renatoaug/platjourney/commit/11006db478bade25568ae22a9f55d976fd8e1243))

## [0.44.0](https://github.com/renatoaug/platjourney/compare/v0.43.0...v0.44.0) (2026-11-01)

### Features

* **server:** prepare ios push and focused notification tips ([#124](https://github.com/renatoaug/platjourney/issues/124)) ([fcc6ec8](https://github.com/renatoaug/platjourney/commit/fcc6ec869d986a2a4952ab40c469fc3d3d1e8b17))

## [0.43.0](https://github.com/renatoaug/platjourney/compare/v0.42.0...v0.43.0) (2026-10-31)

### Features

* **web:** pages opened from a push notification carry from=push ([#123](https://github.com/renatoaug/platjourney/issues/123)) ([2aa5c31](https://github.com/renatoaug/platjourney/commit/2aa5c31c433ece252f6a7bf58920cb32a52e0a17))

## [0.42.0](https://github.com/renatoaug/platjourney/compare/v0.41.0...v0.42.0) (2026-10-31)

### Features

* **server:** plugins notify players, and the bell asks for push once ([#122](https://github.com/renatoaug/platjourney/issues/122)) ([bde1e7f](https://github.com/renatoaug/platjourney/commit/bde1e7f4bbcb5653b3b37d50d718e9c6e2459159))

## [0.41.0](https://github.com/renatoaug/platjourney/compare/v0.40.0...v0.41.0) (2026-10-31)

### Features

* **web:** speak a chat question and transcribe it with the game's names ([#121](https://github.com/renatoaug/platjourney/issues/121)) ([8716185](https://github.com/renatoaug/platjourney/commit/8716185607bc9151079311915add1987100da39f))

## [0.40.0](https://github.com/renatoaug/platjourney/compare/v0.39.0...v0.40.0) (2026-10-31)

### Features

* **server:** fresh trophies before nexo answers ([#120](https://github.com/renatoaug/platjourney/issues/120)) ([987a619](https://github.com/renatoaug/platjourney/commit/987a6196d373749e3a03d5fdbe5eb69222527f4e))

## [0.39.0](https://github.com/renatoaug/platjourney/compare/v0.38.9...v0.39.0) (2026-10-31)

### Features

* **ai:** nexo says why a suggested trophy fits now ([#119](https://github.com/renatoaug/platjourney/issues/119)) ([c72cbb0](https://github.com/renatoaug/platjourney/commit/c72cbb006dca75c84be90512a2ade5a9acdd8890))

## [0.38.9](https://github.com/renatoaug/platjourney/compare/v0.38.8...v0.38.9) (2026-10-31)

### Bug Fixes

* **ai:** say a detail is missing from the guide only when the player asked for it ([#118](https://github.com/renatoaug/platjourney/issues/118)) ([d42883a](https://github.com/renatoaug/platjourney/commit/d42883a66c53dec9a317693da4ae00cd1c0ce04e))

## [0.38.8](https://github.com/renatoaug/platjourney/compare/v0.38.7...v0.38.8) (2026-10-30)

### Bug Fixes

* **ai:** progress summary only when the player asks what is left ([#117](https://github.com/renatoaug/platjourney/issues/117)) ([c4e6978](https://github.com/renatoaug/platjourney/commit/c4e697887010d084cbcef452ccd3d34cc48b6778))

## [0.38.7](https://github.com/renatoaug/platjourney/compare/v0.38.6...v0.38.7) (2026-10-30)

### Bug Fixes

* **ai:** Nexo answers in the account's language and translates place names with the original ([#116](https://github.com/renatoaug/platjourney/issues/116)) ([ed0b411](https://github.com/renatoaug/platjourney/commit/ed0b41188c567127b974a3ae91a6229f7f3c885b))

## [0.38.6](https://github.com/renatoaug/platjourney/compare/v0.38.5...v0.38.6) (2026-10-30)

### Bug Fixes

* **server:** sessions list only the trophies that pop in them ([#115](https://github.com/renatoaug/platjourney/issues/115)) ([f7c05b7](https://github.com/renatoaug/platjourney/commit/f7c05b74173c25aafc7c7fd9b2751c18c1d4971d))

## [0.38.5](https://github.com/renatoaug/platjourney/compare/v0.38.4...v0.38.5) (2026-10-30)

### Bug Fixes

* **server:** one step per trophy in session plans ([#114](https://github.com/renatoaug/platjourney/issues/114)) ([c029140](https://github.com/renatoaug/platjourney/commit/c029140a6136369dcadb44f8e6b3ff9acb803f2d))

## [0.38.4](https://github.com/renatoaug/platjourney/compare/v0.38.3...v0.38.4) (2026-10-29)

### Bug Fixes

* **web:** say an unplayed session plan waits for the session, with the day ([#113](https://github.com/renatoaug/platjourney/issues/113)) ([f33a832](https://github.com/renatoaug/platjourney/commit/f33a83210132ae9d2d746e5f65f26d8f50282558))

## [0.38.3](https://github.com/renatoaug/platjourney/compare/v0.38.2...v0.38.3) (2026-10-29)

### Bug Fixes

* **web:** keep the picked route stop and match its skeleton to the mission log ([#112](https://github.com/renatoaug/platjourney/issues/112)) ([3e413b2](https://github.com/renatoaug/platjourney/commit/3e413b2e65b05bada560046ca77c27a0826bfece))

## [0.38.2](https://github.com/renatoaug/platjourney/compare/v0.38.1...v0.38.2) (2026-10-29)

### Bug Fixes

* **web:** restyle the open session route as a mission log ([#111](https://github.com/renatoaug/platjourney/issues/111)) ([cc3580b](https://github.com/renatoaug/platjourney/commit/cc3580b12697b6d30f35c7f10cab1a6b2198be79))

## [0.38.1](https://github.com/renatoaug/platjourney/compare/v0.38.0...v0.38.1) (2026-10-29)

### Bug Fixes

* **server:** session plans point at their game again ([#110](https://github.com/renatoaug/platjourney/issues/110)) ([f8c8e75](https://github.com/renatoaug/platjourney/commit/f8c8e752727b4e3a2bc752ee266df469054b533a))

## [0.38.0](https://github.com/renatoaug/platjourney/compare/v0.37.1...v0.38.0) (2026-10-29)

### Features

* **ai:** session plans that wait for the sitting, start where the player is and change on a redo ([#109](https://github.com/renatoaug/platjourney/issues/109)) ([441c72d](https://github.com/renatoaug/platjourney/commit/441c72d7becb431e9f7af5f88a2f515ddbc4ef19))

## [0.37.1](https://github.com/renatoaug/platjourney/compare/v0.37.0...v0.37.1) (2026-10-29)

### Bug Fixes

* **web:** phone feedback on stories, interests, cards and the more sheet ([#108](https://github.com/renatoaug/platjourney/issues/108)) ([794917d](https://github.com/renatoaug/platjourney/commit/794917d80cc6437f93deb83ae78abdf584ae7514))

## [0.37.0](https://github.com/renatoaug/platjourney/compare/v0.36.3...v0.37.0) (2026-10-29)

### Features

* **web:** a new visual identity on each game's art ([#107](https://github.com/renatoaug/platjourney/issues/107)) ([13616ae](https://github.com/renatoaug/platjourney/commit/13616ae08140f9bf44c06cdc9356ca82fc811328))

## [0.36.3](https://github.com/renatoaug/platjourney/compare/v0.36.2...v0.36.3) (2026-10-28)

### Bug Fixes

* **guide:** minutes under an hour, and no difficulty guessed from rarity ([#105](https://github.com/renatoaug/platjourney/issues/105)) ([afc82ee](https://github.com/renatoaug/platjourney/commit/afc82eec55a0bf37402ded727af5db59f6065d7f))

## [0.36.2](https://github.com/renatoaug/platjourney/compare/v0.36.1...v0.36.2) (2026-10-28)

### Bug Fixes

* **catalog:** match lists named for a console edition by the game's name ([#104](https://github.com/renatoaug/platjourney/issues/104)) ([06c029a](https://github.com/renatoaug/platjourney/commit/06c029a2e7be3b6c2fb53feb023afe5aa3c4233e))

## [0.36.1](https://github.com/renatoaug/platjourney/compare/v0.36.0...v0.36.1) (2026-10-27)

### Bug Fixes

* **plan:** move plans with an empty field ([#101](https://github.com/renatoaug/platjourney/issues/101)) ([fc578db](https://github.com/renatoaug/platjourney/commit/fc578db9ec31a435942708ad43fa19336dc821d2))

## [0.36.0](https://github.com/renatoaug/platjourney/compare/v0.35.6...v0.36.0) (2026-10-27)

### Features

* **plan:** keep every session plan and how it ended ([#100](https://github.com/renatoaug/platjourney/issues/100)) ([aebb163](https://github.com/renatoaug/platjourney/commit/aebb163f58d6400434aff96271c5328d7f8b34d3))

## [0.35.6](https://github.com/renatoaug/platjourney/compare/v0.35.5...v0.35.6) (2026-10-27)

### Bug Fixes

* **nexo:** open what-is-left answers with a summary ([#98](https://github.com/renatoaug/platjourney/issues/98)) ([b9c0e01](https://github.com/renatoaug/platjourney/commit/b9c0e013bdf913af8590d207b49e3296897785eb))

## [0.35.5](https://github.com/renatoaug/platjourney/compare/v0.35.4...v0.35.5) (2026-10-27)

### Bug Fixes

* **nexo:** sharper answers and plans ([#97](https://github.com/renatoaug/platjourney/issues/97)) ([8123918](https://github.com/renatoaug/platjourney/commit/8123918e5c06da4474eaa4de986cfdbd8e8d2d9b))

## [0.35.4](https://github.com/renatoaug/platjourney/compare/v0.35.3...v0.35.4) (2026-10-27)

### Bug Fixes

* **catalog:** give titles named in another script their own game ([#96](https://github.com/renatoaug/platjourney/issues/96)) ([4303ac2](https://github.com/renatoaug/platjourney/commit/4303ac208e350328567b017922a71f6f2a29fc62))

## [0.35.3](https://github.com/renatoaug/platjourney/compare/v0.35.2...v0.35.3) (2026-10-27)

### Bug Fixes

* **guide:** count guide requests once per player ([#95](https://github.com/renatoaug/platjourney/issues/95)) ([190dbfa](https://github.com/renatoaug/platjourney/commit/190dbfab3327ee8f16eaa38bc38ed714da7cc8a2))

## [0.35.2](https://github.com/renatoaug/platjourney/compare/v0.35.1...v0.35.2) (2026-10-27)

### Bug Fixes

* **playtime:** stop adding store names to the catalog ([#94](https://github.com/renatoaug/platjourney/issues/94)) ([007b404](https://github.com/renatoaug/platjourney/commit/007b404768a1d357841dae9deb53e6325ba8c059))

## [0.35.1](https://github.com/renatoaug/platjourney/compare/v0.35.0...v0.35.1) (2026-10-27)

### Bug Fixes

* **watcher:** send the session notice once when checks queue up ([#93](https://github.com/renatoaug/platjourney/issues/93)) ([d16839f](https://github.com/renatoaug/platjourney/commit/d16839f239226849b79c5b76016635fa9edb0c63))

## [0.35.0](https://github.com/renatoaug/platjourney/compare/v0.34.1...v0.35.0) (2026-10-26)

### Features

* **ai:** favor the chapter a question names in the deep guide ([#92](https://github.com/renatoaug/platjourney/issues/92)) ([46bb6b3](https://github.com/renatoaug/platjourney/commit/46bb6b3796a7ae88eec2a20f88fc81a4a2c6e16f))

## [0.34.1](https://github.com/renatoaug/platjourney/compare/v0.34.0...v0.34.1) (2026-10-25)

## [0.34.0](https://github.com/renatoaug/platjourney/compare/v0.33.0...v0.34.0) (2026-10-24)

### Features

* **evals:** real player questions in the viewer, promoted to the golden set ([#91](https://github.com/renatoaug/platjourney/issues/91)) ([6194461](https://github.com/renatoaug/platjourney/commit/6194461b7325607855c953128607547d1e82ebaa))

## [0.33.0](https://github.com/renatoaug/platjourney/compare/v0.32.1...v0.33.0) (2026-10-24)

### Features

* **ai:** search the deep guide in English with keywords and vectors ([#89](https://github.com/renatoaug/platjourney/issues/89)) ([dcfdf61](https://github.com/renatoaug/platjourney/commit/dcfdf618587b935e535436a43f1180d24e38ae2e))

## [0.32.1](https://github.com/renatoaug/platjourney/compare/v0.32.0...v0.32.1) (2026-10-24)

### Bug Fixes

* **server:** plural checklist summary, relief under the trophy, no story focus next to a checklist ([#88](https://github.com/renatoaug/platjourney/issues/88)) ([8f19b66](https://github.com/renatoaug/platjourney/commit/8f19b6669a02d11e8e91c5f7f6c0ed83a855ed44))

## [0.32.0](https://github.com/renatoaug/platjourney/compare/v0.31.11...v0.32.0) (2026-10-24)

### Features

* **server:** chapter checklist and named missables in notices ([#87](https://github.com/renatoaug/platjourney/issues/87)) ([c0e1164](https://github.com/renatoaug/platjourney/commit/c0e1164b6d4f94e5b4e41621e5e4160d2eb059b4))

## [0.31.11](https://github.com/renatoaug/platjourney/compare/v0.31.10...v0.31.11) (2026-10-24)

## [0.31.10](https://github.com/renatoaug/platjourney/compare/v0.31.9...v0.31.10) (2026-10-24)

## [0.31.9](https://github.com/renatoaug/platjourney/compare/v0.31.8...v0.31.9) (2026-10-24)

## [0.31.8](https://github.com/renatoaug/platjourney/compare/v0.31.7...v0.31.8) (2026-10-24)

## [0.31.7](https://github.com/renatoaug/platjourney/compare/v0.31.6...v0.31.7) (2026-10-23)

### Bug Fixes

* **web:** difficulty meter fits narrow cards ([#78](https://github.com/renatoaug/platjourney/issues/78)) ([80d87b3](https://github.com/renatoaug/platjourney/commit/80d87b30e8a1362ae61bc08b7ab5193c313a89cf))

## [0.31.6](https://github.com/renatoaug/platjourney/compare/v0.31.5...v0.31.6) (2026-10-23)

### Bug Fixes

* **catalog:** keep store editions of a known game out of the release sync ([#77](https://github.com/renatoaug/platjourney/issues/77)) ([cfa4cb7](https://github.com/renatoaug/platjourney/commit/cfa4cb7cb3e7f5a3a4506f24e148c4c8babf4c2f))

## [0.31.5](https://github.com/renatoaug/platjourney/compare/v0.31.4...v0.31.5) (2026-10-23)

### Bug Fixes

* **notices:** send the next stretch's collectibles as written, not through Nexo ([#76](https://github.com/renatoaug/platjourney/issues/76)) ([97bb68f](https://github.com/renatoaug/platjourney/commit/97bb68f827d38b20dfef673eacac2ff1a6034427))

## [0.31.4](https://github.com/renatoaug/platjourney/compare/v0.31.3...v0.31.4) (2026-10-23)

### Bug Fixes

* **notices:** keep the stretch's collectibles in the short session notice ([#75](https://github.com/renatoaug/platjourney/issues/75)) ([39e6a16](https://github.com/renatoaug/platjourney/commit/39e6a16589b1c30fbda643852427d4dbbf96c7f9))

## [0.31.3](https://github.com/renatoaug/platjourney/compare/v0.31.2...v0.31.3) (2026-10-22)

### Bug Fixes

* **notices:** collectible name on its own line in the stretch block ([#74](https://github.com/renatoaug/platjourney/issues/74)) ([0fa0cba](https://github.com/renatoaug/platjourney/commit/0fa0cbaa1d68e367a1baa8d2e2da5e1c2ba0ecf3))

## [0.31.2](https://github.com/renatoaug/platjourney/compare/v0.31.1...v0.31.2) (2026-10-22)

### Bug Fixes

* **notices:** first trophy, later-phase focus and the stretch's tips ([#73](https://github.com/renatoaug/platjourney/issues/73)) ([f1fee60](https://github.com/renatoaug/platjourney/commit/f1fee60d3cd11892d39065e04001454062943e6c))

## [0.31.1](https://github.com/renatoaug/platjourney/compare/v0.31.0...v0.31.1) (2026-10-22)

### Bug Fixes

* **ai:** append the next passage to one cut after a title ([#72](https://github.com/renatoaug/platjourney/issues/72)) ([ae27760](https://github.com/renatoaug/platjourney/commit/ae2776046675d23c7eb9bdbb4d7805eb77e56d79))

## [0.31.0](https://github.com/renatoaug/platjourney/compare/v0.30.0...v0.31.0) (2026-10-21)

### Features

* **web:** addresses without the hash ([#71](https://github.com/renatoaug/platjourney/issues/71)) ([a6535e2](https://github.com/renatoaug/platjourney/commit/a6535e2c20b8a1656cbc94461619fd9fb762d8ee))

## [0.30.0](https://github.com/renatoaug/platjourney/compare/v0.29.0...v0.30.0) (2026-10-21)

### Features

* **web:** a digest of deals with the covers of its games ([#70](https://github.com/renatoaug/platjourney/issues/70)) ([730c10d](https://github.com/renatoaug/platjourney/commit/730c10d9dbeed17f411778afd36c4cf691a7e488))

## [0.29.0](https://github.com/renatoaug/platjourney/compare/v0.28.1...v0.29.0) (2026-10-21)

### Features

* **mcp:** an assistant's list of picks from the player's taste ([#69](https://github.com/renatoaug/platjourney/issues/69)) ([cf7ca47](https://github.com/renatoaug/platjourney/commit/cf7ca477a1725f09d6181d2e722beb5b859a0500))

## [0.28.1](https://github.com/renatoaug/platjourney/compare/v0.28.0...v0.28.1) (2026-10-20)

## [0.28.0](https://github.com/renatoaug/platjourney/compare/v0.27.1...v0.28.0) (2026-10-20)

### Features

* **web:** an assistant's pick in "O que jogar agora?" ([#67](https://github.com/renatoaug/platjourney/issues/67)) ([2299ded](https://github.com/renatoaug/platjourney/commit/2299dedf1aed0af3f8cf8b78cf4387ef3b98556e))

## [0.27.1](https://github.com/renatoaug/platjourney/compare/v0.27.0...v0.27.1) (2026-10-20)

### Bug Fixes

* **mcp:** remind the assistant to save, in the results it reads ([#66](https://github.com/renatoaug/platjourney/issues/66)) ([ace1b46](https://github.com/renatoaug/platjourney/commit/ace1b46f9c0b4c7af3c395315c6455cd179c500e))

## [0.27.0](https://github.com/renatoaug/platjourney/compare/v0.26.0...v0.27.0) (2026-10-20)

### Features

* **mcp:** keep what an assistant settles in the chat ([#65](https://github.com/renatoaug/platjourney/issues/65)) ([070e85f](https://github.com/renatoaug/platjourney/commit/070e85f7e968ae5c32b2745b53ea7fc7fd0e8ebf))

## [0.26.0](https://github.com/renatoaug/platjourney/compare/v0.25.5...v0.26.0) (2026-10-20)

### Features

* **web:** suggestions of what to ask a connected assistant, and disconnecting in red ([116c9f2](https://github.com/renatoaug/platjourney/commit/116c9f24b011929fe4132f1945ffc65e1c4e45f3))

## [0.25.5](https://github.com/renatoaug/platjourney/compare/v0.25.4...v0.25.5) (2026-10-20)

### Bug Fixes

* **web:** the transparent favicon in the browser tab again ([c9743dd](https://github.com/renatoaug/platjourney/commit/c9743dd3b95c20470978e0bfed4786a244ef6562))

## [0.25.4](https://github.com/renatoaug/platjourney/compare/v0.25.3...v0.25.4) (2026-10-20)

### Bug Fixes

* **web:** copy buttons that say they copied, and a consent page that fits ([#64](https://github.com/renatoaug/platjourney/issues/64)) ([524aa70](https://github.com/renatoaug/platjourney/commit/524aa70b2eda42584c8204745b7e17817b2c26b2))

## [0.25.3](https://github.com/renatoaug/platjourney/compare/v0.25.2...v0.25.3) (2026-10-20)

### Bug Fixes

* **server:** draw the app icon without a mask and let any client revoke a token ([#63](https://github.com/renatoaug/platjourney/issues/63)) ([f27a1b6](https://github.com/renatoaug/platjourney/commit/f27a1b6f0ba38e021fc2ab48e6a48546e28b0385))

## [0.25.2](https://github.com/renatoaug/platjourney/compare/v0.25.1...v0.25.2) (2026-10-20)

### Bug Fixes

* **server:** end a connection when the assistant revokes it, and keep one per assistant ([#62](https://github.com/renatoaug/platjourney/issues/62)) ([d469c04](https://github.com/renatoaug/platjourney/commit/d469c04f206e87e1af8ba9b51e72abf18953e108))

## [0.25.1](https://github.com/renatoaug/platjourney/compare/v0.25.0...v0.25.1) (2026-10-20)

### Bug Fixes

* **server:** show the app icon in assistants' connector lists ([#61](https://github.com/renatoaug/platjourney/issues/61)) ([ec537d4](https://github.com/renatoaug/platjourney/commit/ec537d4eab2c16b0beac87499a91635673ace294))

## [0.25.0](https://github.com/renatoaug/platjourney/compare/v0.24.0...v0.25.0) (2026-10-20)

### Features

* **server:** use PlatJourney from assistants through an MCP server ([#60](https://github.com/renatoaug/platjourney/issues/60)) ([5808358](https://github.com/renatoaug/platjourney/commit/58083580d40bbcf372712a4a88fc13538bb0c75b))

## [0.24.0](https://github.com/renatoaug/platjourney/compare/v0.23.0...v0.24.0) (2026-10-19)

### Features

* **server:** a per-address budget across the API, set by the instance ([#59](https://github.com/renatoaug/platjourney/issues/59)) ([162348c](https://github.com/renatoaug/platjourney/commit/162348c47671bf3f94a8cd40daf87f204164fa3a))

## [0.23.0](https://github.com/renatoaug/platjourney/compare/v0.22.1...v0.23.0) (2026-10-19)

### Features

* **discover:** what to play now, with a mood and where to look ([#58](https://github.com/renatoaug/platjourney/issues/58)) ([34d102d](https://github.com/renatoaug/platjourney/commit/34d102d929266eb83cf6cf2c57d5fd241c18c474))

## [0.22.1](https://github.com/renatoaug/platjourney/compare/v0.22.0...v0.22.1) (2026-10-17)

### Bug Fixes

* **ai:** the answers eval gets the guide and the trophy list, Nexo stops suggesting earned trophies and starts with the starting tips ([#57](https://github.com/renatoaug/platjourney/issues/57)) ([b7cede2](https://github.com/renatoaug/platjourney/commit/b7cede2460354dcb6ab5d87d7a4f19025ba7237a))

## [0.22.0](https://github.com/renatoaug/platjourney/compare/v0.21.0...v0.22.0) (2026-10-17)

### Features

* **ai:** run the evals through the Codex CLI, and a Telegram message marks notices read ([#56](https://github.com/renatoaug/platjourney/issues/56)) ([498f331](https://github.com/renatoaug/platjourney/commit/498f3316a7d560c094df6c9682c23fb0895d1a55))

## [0.21.0](https://github.com/renatoaug/platjourney/compare/v0.20.2...v0.21.0) (2026-10-17)

### Features

* **web:** blur behind the open notifications, bell tooltip and a shorter settings select ([#55](https://github.com/renatoaug/platjourney/issues/55)) ([9eb2ec0](https://github.com/renatoaug/platjourney/commit/9eb2ec0292b13782b57ee6844ef958183dea27f4))

## [0.20.2](https://github.com/renatoaug/platjourney/compare/v0.20.1...v0.20.2) (2026-10-17)

### Bug Fixes

* **web:** settings show a saved preference right away ([#54](https://github.com/renatoaug/platjourney/issues/54)) ([5fc3b2a](https://github.com/renatoaug/platjourney/commit/5fc3b2a6587b9fd80563d1102d44ad91b072946b))

## [0.20.1](https://github.com/renatoaug/platjourney/compare/v0.20.0...v0.20.1) (2026-10-17)

### Bug Fixes

* **web:** clearer PS Plus hint and a select that keeps its width on phones ([#53](https://github.com/renatoaug/platjourney/issues/53)) ([e79dbfe](https://github.com/renatoaug/platjourney/commit/e79dbfe7c63e05f9346ce469c93f9ce8432dad16))

## [0.20.0](https://github.com/renatoaug/platjourney/compare/v0.19.2...v0.20.0) (2026-10-16)

### Features

* **notifications:** web push on the device, channel choice and a settings page ([#52](https://github.com/renatoaug/platjourney/issues/52)) ([137854e](https://github.com/renatoaug/platjourney/commit/137854e7975656248646313e8394282982f53315))

## [0.19.2](https://github.com/renatoaug/platjourney/compare/v0.19.1...v0.19.2) (2026-10-16)

### Bug Fixes

* **telegram:** clearer unlock notices and colons instead of dashes ([#51](https://github.com/renatoaug/platjourney/issues/51)) ([2d36a40](https://github.com/renatoaug/platjourney/commit/2d36a40938eb0b62b0e10ba0924a59869424211d))

## [0.19.1](https://github.com/renatoaug/platjourney/compare/v0.19.0...v0.19.1) (2026-10-15)

### Bug Fixes

* **discover:** Nexo's saved picks on every visit, a save button on every card, no hairline on hover ([#50](https://github.com/renatoaug/platjourney/issues/50)) ([ae8596a](https://github.com/renatoaug/platjourney/commit/ae8596aee7846a53f07f0833dcde9a1116c2ee0a))

## [0.19.0](https://github.com/renatoaug/platjourney/compare/v0.18.0...v0.19.0) (2026-10-15)

### Features

* **recommendations:** similar games from a graph, Nexo's picks on demand ([#49](https://github.com/renatoaug/platjourney/issues/49)) ([0b582aa](https://github.com/renatoaug/platjourney/commit/0b582aaf6e5911ded57ea269933a12dab5fefe8f))

## [0.18.0](https://github.com/renatoaug/platjourney/compare/v0.17.4...v0.18.0) (2026-10-15)

### Features

* **interests:** "Já tenho" hides a saved game from the deals ([#48](https://github.com/renatoaug/platjourney/issues/48)) ([5efa7ae](https://github.com/renatoaug/platjourney/commit/5efa7ae173d5f0c54945fb9d0f52e2e51e4abd82))

## [0.17.4](https://github.com/renatoaug/platjourney/compare/v0.17.3...v0.17.4) (2026-10-15)

### Bug Fixes

* account recovery, Telegram links, title lookups and plugin isolation ([#47](https://github.com/renatoaug/platjourney/issues/47)) ([1499158](https://github.com/renatoaug/platjourney/commit/14991586d6c23290bb077a7c09003706da6733a6))

## [0.17.3](https://github.com/renatoaug/platjourney/compare/v0.17.2...v0.17.3) (2026-10-15)

## [0.17.2](https://github.com/renatoaug/platjourney/compare/v0.17.1...v0.17.2) (2026-10-15)

### Bug Fixes

* **notices:** one short line when the same game is opened again with nothing new ([#45](https://github.com/renatoaug/platjourney/issues/45)) ([a8fd629](https://github.com/renatoaug/platjourney/commit/a8fd6298480cc63f0830bcd2f69e04a9dde43f76))

## [0.17.1](https://github.com/renatoaug/platjourney/compare/v0.17.0...v0.17.1) (2026-10-14)

### Bug Fixes

* **notices:** phases describe trophies, never where the player is ([#44](https://github.com/renatoaug/platjourney/issues/44)) ([e3d7e39](https://github.com/renatoaug/platjourney/commit/e3d7e3921a35716fb74508a7101a65398aef793f))

## [0.17.0](https://github.com/renatoaug/platjourney/compare/v0.16.0...v0.17.0) (2026-10-14)

### Features

* **plugins:** let a plugin add sources to the page's security policy ([#43](https://github.com/renatoaug/platjourney/issues/43)) ([1f882da](https://github.com/renatoaug/platjourney/commit/1f882da0a592537bafc6350be5a8fd3515309717))

## [0.16.0](https://github.com/renatoaug/platjourney/compare/v0.15.1...v0.16.0) (2026-10-14)

### Features

* **plugins:** reach any component and any request without slots ([#42](https://github.com/renatoaug/platjourney/issues/42)) ([8c890c6](https://github.com/renatoaug/platjourney/commit/8c890c60f73415d7fcf2fed1e96ff2d78ebf04cd))

## [0.15.1](https://github.com/renatoaug/platjourney/compare/v0.15.0...v0.15.1) (2026-10-14)

### Bug Fixes

* **deals:** one notice per day, and the demo and tour show the new features ([#41](https://github.com/renatoaug/platjourney/issues/41)) ([66735a1](https://github.com/renatoaug/platjourney/commit/66735a197c830118b02880234fdfd1fbb21cec40))

## [0.15.0](https://github.com/renatoaug/platjourney/compare/v0.14.0...v0.15.0) (2026-10-14)

### Features

* **web:** discovery revamp with search, guides filters, releases and deals ([#39](https://github.com/renatoaug/platjourney/issues/39)) ([d0e8e3d](https://github.com/renatoaug/platjourney/commit/d0e8e3d6b8359b8ee2b48d00a4fb72efd0920387))

### Bug Fixes

* **ci:** keep the pre-push hook out of ci ([#40](https://github.com/renatoaug/platjourney/issues/40)) ([b208d89](https://github.com/renatoaug/platjourney/commit/b208d89e64a2a804d376e8f1282b233059f01af2))

## [0.14.0](https://github.com/renatoaug/platjourney/compare/v0.13.0...v0.14.0) (2026-10-13)

### Features

* **game:** image gallery and an about card on every game page ([#38](https://github.com/renatoaug/platjourney/issues/38)) ([1977905](https://github.com/renatoaug/platjourney/commit/19779055644756ce30311c82ac3b9c4ac179e556))

## [0.13.0](https://github.com/renatoaug/platjourney/compare/v0.12.0...v0.13.0) (2026-10-13)

### Features

* **recommendations:** editable taste profile, no repeats and "Nexo decide" ([#37](https://github.com/renatoaug/platjourney/issues/37)) ([70a1318](https://github.com/renatoaug/platjourney/commit/70a1318c7d17660e8206a732e75d6d00dafedf4d))

## [0.12.0](https://github.com/renatoaug/platjourney/compare/v0.11.1...v0.12.0) (2026-10-12)

### Features

* **mobile:** install from the browser, and a Capacitor app from the same code ([#36](https://github.com/renatoaug/platjourney/issues/36)) ([18aa127](https://github.com/renatoaug/platjourney/commit/18aa12761ac57fec94fc52dcc855747255a4ee94))

## [0.11.1](https://github.com/renatoaug/platjourney/compare/v0.11.0...v0.11.1) (2026-10-11)

## [0.11.0](https://github.com/renatoaug/platjourney/compare/v0.10.1...v0.11.0) (2026-10-11)

### Features

* **telegram:** progress marks in trophy notices, profile skeleton on phones ([#35](https://github.com/renatoaug/platjourney/issues/35)) ([7b91153](https://github.com/renatoaug/platjourney/commit/7b911534503ee8254dd3e16818333a01a2968413))

## [0.10.1](https://github.com/renatoaug/platjourney/compare/v0.10.0...v0.10.1) (2026-10-11)

### Bug Fixes

* **chat:** no zoom on iPhone fields, the counter in the box on the last line ([#34](https://github.com/renatoaug/platjourney/issues/34)) ([5252b4f](https://github.com/renatoaug/platjourney/commit/5252b4f043e9fd58d713fcfa81a26508918e72e8))

## [0.10.0](https://github.com/renatoaug/platjourney/compare/v0.9.0...v0.10.0) (2026-10-11)

### Features

* **nexo:** ask about a trophy from anywhere, the chat keeps its own game ([#33](https://github.com/renatoaug/platjourney/issues/33)) ([f721b64](https://github.com/renatoaug/platjourney/commit/f721b6410517ff0af494568aed8be7f2dd3ab92b))

## [0.9.0](https://github.com/renatoaug/platjourney/compare/v0.8.2...v0.9.0) (2026-10-10)

### Features

* **guide:** summary grouped by moment, roadmap as the second tab ([#32](https://github.com/renatoaug/platjourney/issues/32)) ([4cd6ca1](https://github.com/renatoaug/platjourney/commit/4cd6ca15f0e34778b7fd2104b81afbae83b5b296))

## [0.8.2](https://github.com/renatoaug/platjourney/compare/v0.8.1...v0.8.2) (2026-10-10)

### Bug Fixes

* **trophies:** show the trophy symbol when PSN no longer serves an icon ([#31](https://github.com/renatoaug/platjourney/issues/31)) ([aeadff7](https://github.com/renatoaug/platjourney/commit/aeadff70a8ceea98148c50d22d6b87f283fab1a0))

## [0.8.1](https://github.com/renatoaug/platjourney/compare/v0.8.0...v0.8.1) (2026-10-10)

### Bug Fixes

* **nexo:** no repeated trophy title, no translated names, less filler in unlock notices ([#30](https://github.com/renatoaug/platjourney/issues/30)) ([983ae79](https://github.com/renatoaug/platjourney/commit/983ae796cf7322324902f5ed74b836382e23aebf))

## [0.8.0](https://github.com/renatoaug/platjourney/compare/v0.7.0...v0.8.0) (2026-10-10)

### Features

* **guide:** bold names everywhere and roadmap phases as steps ([#29](https://github.com/renatoaug/platjourney/issues/29)) ([d5b7068](https://github.com/renatoaug/platjourney/commit/d5b70688335b89e7ca389e6331778928decd8c0c))

## [0.7.0](https://github.com/renatoaug/platjourney/compare/v0.6.3...v0.7.0) (2026-10-09)

### Features

* **guide:** highlight the game's names and keep a tip's steps on separate lines ([#28](https://github.com/renatoaug/platjourney/issues/28)) ([bd7f6f5](https://github.com/renatoaug/platjourney/commit/bd7f6f57546a533cc077d8537a821737db67f942))

## [0.6.3](https://github.com/renatoaug/platjourney/compare/v0.6.2...v0.6.3) (2026-10-09)

### Bug Fixes

* **search:** find dotted names typed without the marks and match the guide's sources to Nexo's ([#27](https://github.com/renatoaug/platjourney/issues/27)) ([39a4b91](https://github.com/renatoaug/platjourney/commit/39a4b912c590c6f7187cd701467d0733b93b4d2d))

## [0.6.2](https://github.com/renatoaug/platjourney/compare/v0.6.1...v0.6.2) (2026-10-09)

### Bug Fixes

* **ai:** read the longest article on a guide page ([#26](https://github.com/renatoaug/platjourney/issues/26)) ([f42701b](https://github.com/renatoaug/platjourney/commit/f42701b2b566ea8b8f73aa666c09cf532e716c52))

## [0.6.1](https://github.com/renatoaug/platjourney/compare/v0.6.0...v0.6.1) (2026-10-09)

### Bug Fixes

* **web:** keep the trophies column while a game's trophy list is on its way ([#25](https://github.com/renatoaug/platjourney/issues/25)) ([da08726](https://github.com/renatoaug/platjourney/commit/da08726389faad3ed67b852d4d8c6498aeb0e998))

## [0.6.0](https://github.com/renatoaug/platjourney/compare/v0.5.0...v0.6.0) (2026-10-09)

### Features

* **chat:** one conversation per game, talk about any game, and open Nexo from game pages ([#24](https://github.com/renatoaug/platjourney/issues/24)) ([c50ea2b](https://github.com/renatoaug/platjourney/commit/c50ea2bed2234dced6e6dcff880598e7790de900))

## [0.5.0](https://github.com/renatoaug/platjourney/compare/v0.4.1...v0.5.0) (2026-10-09)

### Features

* **catalog:** match remakes and editions, and let players ask for missing games ([#23](https://github.com/renatoaug/platjourney/issues/23)) ([ba07c3e](https://github.com/renatoaug/platjourney/commit/ba07c3e22b1aa324409104c8a77d006cf92b0bbd))

## [0.4.1](https://github.com/renatoaug/platjourney/compare/v0.4.0...v0.4.1) (2026-10-09)

### Bug Fixes

* **nexo:** cite every source an answer used ([#22](https://github.com/renatoaug/platjourney/issues/22)) ([9a5422e](https://github.com/renatoaug/platjourney/commit/9a5422ec43809d019fffb31cbc9f3f8681ed5295))

## [0.4.0](https://github.com/renatoaug/platjourney/compare/v0.3.0...v0.4.0) (2026-10-09)

### Features

* **chat:** switch the chat's game on the web, link cited sources, and show unknown effort ([#21](https://github.com/renatoaug/platjourney/issues/21)) ([487f967](https://github.com/renatoaug/platjourney/commit/487f9671e6dfd0020627d59f6a96a6aea462455f))

## [0.3.0](https://github.com/renatoaug/platjourney/compare/v0.2.1...v0.3.0) (2026-10-09)

### Features

* **chat:** link the source an answer cites to the passage it came from ([#20](https://github.com/renatoaug/platjourney/issues/20)) ([83e3165](https://github.com/renatoaug/platjourney/commit/83e316552410f6c78a32cc4f866dece15fe60544))

## [0.2.1](https://github.com/renatoaug/platjourney/compare/v0.2.0...v0.2.1) (2026-10-08)

### Bug Fixes

* **notices:** keep one session focus across notices and cite no source in them ([#19](https://github.com/renatoaug/platjourney/issues/19)) ([cd39dea](https://github.com/renatoaug/platjourney/commit/cd39dea21773679751695c5c905ce77ebd6f0191))

## [0.2.0](https://github.com/renatoaug/platjourney/compare/v0.1.2...v0.2.0) (2026-10-08)

### Features

* **evals:** store runs in a database and add a viewer to run and compare them ([#18](https://github.com/renatoaug/platjourney/issues/18)) ([c7f6d5b](https://github.com/renatoaug/platjourney/commit/c7f6d5bc0e62472341f9b6354fc5c5f63a5957e7))

## [0.1.2](https://github.com/renatoaug/platjourney/compare/v0.1.1...v0.1.2) (2026-10-08)

### Bug Fixes

* **watcher:** read a trophy list again when it lags behind the title summary ([#17](https://github.com/renatoaug/platjourney/issues/17)) ([8f1c806](https://github.com/renatoaug/platjourney/commit/8f1c80675bfb62703127168b81a77694e06a2f7a))

## [0.1.1](https://github.com/renatoaug/platjourney/compare/v0.1.0...v0.1.1) (2026-10-08)

### Bug Fixes

* **ci:** render release notes and update every package to latest ([#16](https://github.com/renatoaug/platjourney/issues/16)) ([35dfc18](https://github.com/renatoaug/platjourney/commit/35dfc189fd0ca78606e99f2c52e377240f85b47d))
