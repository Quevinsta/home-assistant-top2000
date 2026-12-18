[Nederlands](dashboardkaarten.md) | **English**

# Top 2000 dashboard cards (v2.0.0-beta.4)

The integration provides seventeen standalone cards. Open Edit dashboard → Add card and search for Top 2000. After installation and restart, refresh the browser. Cards are registered automatically. If they do not appear, manually add `/top2000-cards.js?v=2.0.0-beta.4` as a dashboard resource of type JavaScript module. Do not add the resource twice.

| Card | YAML type |
| --- | --- |
| Now playing | custom:top2000-now-playing-card |
| Countdown | custom:top2000-countdown-card |
| DJ and programming | custom:top2000-program-card |
| Ranking progress | custom:top2000-progress-card |
| Next tracks | custom:top2000-next-tracks-card |
| Server monitoring | custom:top2000-status-card |
| Test mode | custom:top2000-test-card |
| Live radio | custom:top2000-radio-card |
| My voting list | custom:top2000-votes-card |
| My Top 2000 | custom:top2000-vote-progress-card |
| Search ranking | custom:top2000-ranking-card |
| Recently played | custom:top2000-recent-tracks-card |
| Voting list statistics | custom:top2000-vote-statistics-card |
| Favorites | custom:top2000-favorites-card |
| Insights | custom:top2000-insights-card |
| Live timeline | custom:top2000-timeline-card |
| Wrapped | custom:top2000-wrapped-card |

With one installation, entities are detected by role, even with nonstandard entity IDs. For multiple installations, select the entities explicitly for each card. Detected entities are prefilled when adding a card. The default design matches the Control Center; select `style: theme` to use your Home Assistant theme. Now playing displays larger album artwork with the ranking badge over its lower-right corner.

The card editor provides a title, entity selection and card-specific options. The radio card supports a preferred speaker and an optional allowed-speaker list.

Examples:

```yaml
type: custom:top2000-now-playing-card
title: Now playing on NPO Radio 2
show_cover: true
show_rank: true
```

```yaml
type: custom:top2000-radio-card
speaker: media_player.example
speakers:
  - media_player.example
```

The built-in Control Center remains available. The card picker and Now playing display were tested on one Home Assistant installation. Other themes and installation variants were not tested separately.

Since v1.3.1 you can disable the Control Center in the integration options without removing the standalone cards.

Since v1.3.2 administrators can also allow regular users to access the Control Center. This does not change Home Assistant user permissions.

See the [voting lists and notifications guide](stemlijsten.en.md) for the new card and test notifications.

The progress card shows ranked and passed tracks per voting list. The search card uses the loaded ranking through Home Assistant; playing times are approximate. Both cards require the new beta app for estimates and search results.

Ranking search displays the result range and page number. Previous and Next are only displayed when there are multiple pages.


The Live timeline displays observed live tracks only, 25 per page. Simulation and test mode do not populate it.

```yaml
type: custom:top2000-timeline-card
style: top2000
```


For **Next tracks** and **Recently played**, set `count` from 1 to 50 in the visual editor or YAML. Defaults are 5 and 3, respectively.

**Wrapped** shows personal voting-list statistics and an official-chart edition recap, even before the broadcast. Select a list and choose **View my Wrapped**, or **View demo** with fictional data. Download a PNG on the final slide, without the list name or account details. Technical live observations remain separate. The card respects the Control Center spoiler-free preference in the same browser.

```yaml
type: custom:top2000-wrapped-card
style: top2000
```
