# Using Family Chat in automations

What Family Chat offers to automations and scripts, with examples.

| What | Name | Use |
|---|---|---|
| Action | `family_chat.send_message` | Post on the family wall, message a person, or write into an existing chat |
| Action | `family_chat.nudge` | Make a person's phone vibrate, without text |
| Event | `family_chat_message_received` | A new message was posted in any chat |
| Event | `family_chat_reaction` | Someone reacted to a message |
| Event | `family_chat_read` | Someone read a chat |
| Entity | `binary_sensor.family_chat_<name>_has_unread_messages` | Per person: has unread messages |
| Entity | `sensor.family_chat_<name>_unread_messages` | Per person: number of unread messages |
| Other | `todo.add_item` and friends on the chosen lists | Write the shared lists shown in the chat |

Entity ids follow your Home Assistant language; for example in Hungarian they
end in `_van_olvasatlan_uzenet` and `_olvasatlan_uzenetek`.

## Who is the sender?

Both actions decide the sender from who started the call:

- **From an automation** (started by a trigger, no user behind it), the
  message comes from the virtual **Home** sender (its name is the *System name*
  option). There are no limits: urgent messages and nudges are always allowed.
- **Started by a person from the UI** (a dashboard button running a script, a
  car dashboard, and so on), it is sent **as that person**, with the same rules
  as in the chat: urgent only for administrators or the *urgent senders*
  option, one urgent message per chat every 5 minutes, one nudge per person
  per minute.

Messages from Home to a person go into that person's read-only **Home** chat;
wall posts go on the family wall.

## `family_chat.send_message`

| Field | Required | Description |
|---|---|---|
| `message` | yes, unless `camera`, `entity` or `image` is given | The text. Templates, emoji and multiple lines are fine. |
| `to` | no | Recipients. **Leave empty to post on the family wall.** Accepts a person entity (`person.anna`), a Home Assistant user id or a display name (`Anna`, case-insensitive), or a list of them. `wall`, `family` and `all` also mean the family wall. |
| `conversation_id` | no | Write into an existing chat, for example a group. Use either `to` or `conversation_id`, not both. |
| `camera` | no | A camera entity (or a list). Family Chat takes a snapshot itself and attaches it, no separate step needed. |
| `entity` | no | An `image.*` or `media_player.*` entity (or a list) whose current picture is attached, e.g. album art of what is playing. |
| `image` | no | Path of an image file to attach (or a list), for example one saved by `camera.snapshot`. JPEG, PNG, WebP or GIF. The folder must be listed in `allowlist_external_dirs`. |
| `delivery` | no | `normal` (default), `silent` (notification without sound) or `urgent` (also reaches people who muted the chat and breaks through do-not-disturb). |

With several recipients **each person gets a message of their own** (their
Home chat from an automation, the direct chat with the caller otherwise); no
group is created. To write into a group, use `conversation_id`. To get a
chat's id, open the chat, tap its name in the header and choose *Copy chat ID
(for automations)*. It is also at the end of the chat's address in a browser
(`/family-chat/<conversation_id>`) and in the `family_chat_message_received`
event. The family wall is simply `wall`.

The action returns where the messages went:

```yaml
messages:
  - conversation_id: wall
    message_id: 1234
```

Examples:

```yaml
# Family wall
action: family_chat.send_message
data:
  message: "The parcel has arrived 📦"
```

```yaml
# Wall, without sound
action: family_chat.send_message
data:
  message: "Solar today: {{ states('sensor.solar_energy_today') }} kWh ☀️"
  delivery: silent
```

```yaml
# One person (into their Home chat)
action: family_chat.send_message
data:
  to: person.anna
  message: "The car is fully charged 🚗"
```

```yaml
# Several people, one message each
action: family_chat.send_message
data:
  to: [person.anna, person.ben]
  message: "The garage door has been open for 10 minutes!"
```

```yaml
# Urgent
action: family_chat.send_message
data:
  message: "🔥 Smoke alarm: {{ trigger.to_state.name }}"
  delivery: urgent
```

```yaml
# Existing group, and keep the message id
- action: family_chat.send_message
  data:
    conversation_id: 3f2a9c...
    message: "We leave at 7 tomorrow!"
  response_variable: sent
- action: system_log.write
  data:
    message: "Sent message {{ sent.messages[0].message_id }}"
```

### Images and camera snapshots

A message can carry up to 4 images, from `camera`, `entity`, `image`, or any mix. They are
stored like photos sent in the chat: they stay in the chat and can be opened
full size later, and the notification shows the first one as a preview.
With several recipients each gets their own copy. If a camera cannot give a
picture or a file cannot be read, the action fails and nothing is sent.

```yaml
# Someone at the door: snapshot on the family wall
action: family_chat.send_message
data:
  message: "Someone is at the front door 🚪"
  camera: camera.front_door
```

```yaml
# Picture only, to one person
action: family_chat.send_message
data:
  to: person.anna
  camera: camera.garage
```

```yaml
# Album art of what is playing, or an image entity (e.g. a weather map)
action: family_chat.send_message
data:
  message: "Now playing: {{ state_attr('media_player.living_room', 'media_title') }}"
  entity: media_player.living_room
```

The picture is taken straight from the entity (what its `entity_picture`
proxy shows). If the player has no picture, the action fails.

To send a file, its folder must be allowed in `configuration.yaml`
(`camera.snapshot` needs the same):

```yaml
homeassistant:
  allowlist_external_dirs:
    - /config/www/snapshots
```

```yaml
# Snapshot saved first (e.g. you also keep it), then sent
- action: camera.snapshot
  target:
    entity_id: camera.front_door
  data:
    filename: /config/www/snapshots/front_door.jpg
- action: family_chat.send_message
  data:
    message: "Parcel delivered 📦"
    image: /config/www/snapshots/front_door.jpg
```

The image size counts against the *maximum upload size* option.

## `family_chat.nudge`

Vibrates the person's phone (its own *nudge* notification channel with a
distinct pattern), without text. The chat shows a small event line and shakes
if it is open; the person can answer with *👍 Here I am*. A nudge ignores mute
but respects do-not-disturb.

| Field | Required | Description |
|---|---|---|
| `to` | yes | Who to nudge: person entity, user id or name, or a list. |

```yaml
action: family_chat.nudge
data:
  to: person.ben
```

A dashboard button that nudges someone. Run by a person, the nudge comes from
them, in their direct chat:

```yaml
# script.nudge_anna
alias: Nudge Anna
sequence:
  - action: family_chat.nudge
    data:
      to: person.anna
```

```yaml
type: button
name: Nudge Anna
icon: mdi:hand-wave
tap_action:
  action: perform-action
  perform_action: script.nudge_anna
```

## Event `family_chat_message_received`

Fired for every new message in any chat, including messages from Home.

| Key | Meaning |
|---|---|
| `conversation_id` | The chat (`wall` for the family wall) |
| `conversation_kind` | `wall`, `direct`, `group` or `system` (a Home chat) |
| `conversation_name` | Group name (empty for direct chats) |
| `message_id` | The message |
| `sender_id` | Home Assistant user id of the sender (`system` for Home) |
| `sender_name` | Sender's name |
| `text` | The text |
| `attachments` | Number of photos, videos and files |
| `recipients` | User ids of the other members |

Nudges, game cards and the New Year greeting fire it too, with an empty `text`: filter on the text if
you only want written messages. Leave out Home's own messages
(`sender_id != 'system'`) so that an automation that answers does not trigger
itself.

```yaml
# Read wall posts aloud
triggers:
  - trigger: event
    event_type: family_chat_message_received
    event_data:
      conversation_id: wall
conditions:
  - "{{ trigger.event.data.text | length > 0 }}"
  - "{{ trigger.event.data.sender_id != 'system' }}"
actions:
  - action: tts.speak
    target:
      entity_id: tts.example
    data:
      media_player_entity_id: media_player.living_room
      message: "{{ trigger.event.data.sender_name }} says: {{ trigger.event.data.text }}"
```

```yaml
# A simple command on the wall
triggers:
  - trigger: event
    event_type: family_chat_message_received
    event_data:
      conversation_id: wall
conditions:
  - "{{ trigger.event.data.text | lower | trim == 'gate' }}"
actions:
  - action: cover.open_cover
    target:
      entity_id: cover.gate
  - action: family_chat.send_message
    data:
      message: "Gate open ✅"
      delivery: silent
```

Everyone in the family can write on the wall, so choose such commands with care.

## Event `family_chat_reaction`

Keys: `conversation_id`, `message_id`, `user_id` (who reacted), `emoji`
(`null` when the reaction was taken back).

```yaml
# 1: ask (needs an input_text helper)
actions:
  - action: family_chat.send_message
    data:
      message: "The garage is still open. Close it? (👍 = yes)"
    response_variable: question
  - action: input_text.set_value
    target:
      entity_id: input_text.garage_question_id
    data:
      value: "{{ question.messages[0].message_id }}"

# 2: act on the reaction
triggers:
  - trigger: event
    event_type: family_chat_reaction
conditions:
  - "{{ trigger.event.data.message_id | string == states('input_text.garage_question_id') }}"
  - "{{ trigger.event.data.emoji == '👍' }}"
actions:
  - action: cover.close_cover
    target:
      entity_id: cover.garage
```

## Event `family_chat_read`

Keys: `conversation_id`, `user_id` (who read), `last_read_id` (the newest
message they have read).

## Unread sensors

Every participant has a binary sensor (*Has unread messages*) and a sensor
(*Unread messages*, the total over all chats). Both carry the attributes
`person` and `user_id`.

```yaml
# Remind someone who comes home with unread messages
triggers:
  - trigger: state
    entity_id: person.ben
    to: home
conditions:
  - condition: state
    entity_id: binary_sensor.family_chat_ben_has_unread_messages
    state: "on"
actions:
  - action: family_chat.send_message
    data:
      message: "Ben, you have {{ states('sensor.family_chat_ben_unread_messages') }} unread messages 📬"
      delivery: silent
```

```yaml
# Nudge after 30 minutes unread
triggers:
  - trigger: state
    entity_id: binary_sensor.family_chat_anna_has_unread_messages
    to: "on"
    for: "00:30:00"
actions:
  - action: family_chat.nudge
    data:
      to: person.anna
```

## Notification buttons

*Reply*, *Mark as read* and *👍 Here I am* on phone notifications are handled
by the integration itself; no automation is needed.

## Shared lists

The lists in the chat are ordinary `todo` entities chosen in the options, so
the usual `todo.*` actions work and changes show in the chat right away (with
the unread badge for the others).

```yaml
action: todo.add_item
target:
  entity_id: todo.shopping_list
data:
  item: Milk
```

The duplicate check of the chat does not apply to `todo.add_item`. To avoid
duplicates, look first:

```yaml
- action: todo.get_items
  target:
    entity_id: todo.shopping_list
  data:
    status: needs_action
  response_variable: list
- if:
    - "{{ 'milk' not in list['todo.shopping_list']['items'] | map(attribute='summary') | map('lower') | list }}"
  then:
    - action: todo.add_item
      target:
        entity_id: todo.shopping_list
      data:
        item: Milk
```

`todo.update_item` (with `status: completed` or `needs_action`) ticks an item
off or puts it back; `todo.remove_item` deletes it. The *Notify about new list
items* option only covers items added from the chat; send a silent
`family_chat.send_message` yourself if an automation should tell the others.

## Not available to automations

- Sending photos or files (`send_message` sends text only).
- Creating groups, editing or deleting messages, clearing chats, starting games.
- Chat commands such as `/silent`, `/sos` or `/list` work only in the app;
  use the `delivery` field and the `todo.*` actions instead.
