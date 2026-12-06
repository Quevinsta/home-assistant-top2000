[Nederlands](stemlijsten.md) | **English**

# My voting list – v1.5.0-beta.2

## Installation and updates

Back up Home Assistant and the app data. Update the Top 2000 app to 0.4.0-beta.2 and then the integration to 0.10.0-beta.2. Restart Home Assistant and refresh the browser. Do not remove existing entities or configurations.

## Import a voting list

1. Open the Top 2000 app web interface (Server management).
2. Give the list a recognisable name and paste the personal link from the official NPO confirmation email. Alternatively enter tracks manually, one per line: `Artist | Title`.
3. Save the list. Up to 35 tracks per list and ten lists per installation are supported.
4. Open **Mijn stemlijst** (My voting list) in the Control Center (collapsed by default; click its title) or add the standalone card to your dashboard.

The URL is not stored. Lists are shared with users who can access the local API and Home Assistant entities. Keep the API internal and avoid sensitive list names.

## Notifications

Import the official ranking for the same edition when available. Only exactly matched tracks qualify. During the live broadcast, the integration fires the `top2000_stemlijst` event at 5, 3, 1 and 0 positions away, at most once per list, edition, position and distance for each integration installation. Distance 0 means now live. Distance is not a time estimate. No real events are produced outside the live broadcast.

### Mobile push notification

Create a Home Assistant automation, open the YAML editor and paste the full example. Replace `notify.example_phone` with your own phone notification entity. If needed, select it in the Home Assistant action editor.

```yaml
alias: Top 2000 - My voting list
description: Notify when a voted track is next
triggers:
  - trigger: event
    event_type: top2000_stemlijst
    event_data:
      distance: 1
conditions: []
actions:
  - action: notify.send_message
    target:
      entity_id: notify.example_phone
    data:
      title: "Top 2000 – your song is coming up!"
      message: >-
        {{ trigger.event.data.artist }} – {{ trigger.event.data.title }}
        (position {{ trigger.event.data.position | default('unknown', true) }})
        from {{ trigger.event.data.list_name }}.
mode: queued
```

This example also receives test events. Add `test: false` under `event_data` for real events only. Optionally add `list_name: My list` to filter by one list.

### Telegram

Use the same event trigger and select your installation's Telegram action. Use a message such as `{{ trigger.event.data.artist }} – {{ trigger.event.data.title }} is coming up!`. Select the desired chat in the action editor.

### AWTRIX

Use the same event trigger and select your existing AWTRIX notification action or script. Use `{{ trigger.event.data.artist }} – {{ trigger.event.data.title }}` as the text and optionally choose your own Top 2000 icon. The exact action and parameters depend on your AWTRIX installation.

## Testing

Open My voting list as an administrator, select a list and distance (5, 3, 1 or 0) and send a test notification. The automation must be enabled and must not exclude test events. You can also listen for `top2000_stemlijst` in Developer tools → Events. Test events contain `test: true`, real events `test: false`. Testing does not affect deduplication of real notifications.

The beta was tested on one Home Assistant installation. The actual 2026 broadcast and ranking still need validation.

## Personal progress

The `custom:top2000-vote-progress-card` shows vote counts, exact matches, ambiguous matches and passed positions per list. Progress is based on passed positions, not confirmed playback history. Without the current ranking, progress is unknown. Playing times are rough estimates; existing notifications remain based on the live position.
