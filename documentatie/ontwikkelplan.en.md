[Nederlands](ontwikkelplan.md) | **English**

# Development plan

Stable version 1.9.9 remains available. New features are developed in beta first.

## 2.0.0 – Top 2000 Wrapped

Goal: make reliable recording available before 25 December 2026, so the edition can be observed from the start.

| Phase | Feature |
| --- | --- |
| Beta 1 | Local observations, coverage, daily and artist statistics, current voting lists, edition archive and first Wrapped section |
| Beta 2 | Visual year recap, safe fictional demo and standalone dashboard card |
| Beta 3 | Personal voting-list Wrapped, edition recap, local PNG export and historical comparison where available |

The technical summary grows during the broadcast. Personal and edition Wrapped are available before the broadcast once the official chart is loaded. The integration must be online to observe entries. Missing tracks are not inferred. Personal listening duration is not measured, including on TV or external audio players. Test mode does not count. A compact previous-edition summary is stored locally when a new edition starts; historical vote comparisons use only saved lists with the same name and available charts.

Before release: automated tests, Home Assistant field testing and privacy review. Preserve existing entities and data.

Historical data: [Top 2000 Database – Erwin Groenhof](https://top2000database.wordpress.com/).
