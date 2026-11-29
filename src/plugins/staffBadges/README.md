# StaffBadges

Shows a staff tag next to server members' names in messages and the member list, in the style of Discord's native APP tag. It brings back what the old MoreUserTags plugin did, without patching Discord's tag component.

## Tags

Only the highest matching tag is shown, in this order:

| Tag | Requirement |
| --- | --- |
| WEBHOOK | Message sent by a webhook |
| OWNER | The actual server owner |
| ADMIN | Administrator |
| STAFF | Manage Server, Manage Channels or Manage Roles |
| MOD | Manage Messages, Kick Members or Ban Members |
| VC MOD | Move Members, Mute Members or Deafen Members |
| CHAT MOD | Moderate Members (timeout) |

Permissions combine every role of the member, including @everyone, and the overwrites of the current channel. Role names do not matter: a Developer role granting Administrator displays ADMIN.

## Bots and forum posts

On bots, the permission is merged into the APP tag as a single tag, for example `✓ APP・ADMIN`, keeping the verified checkmark. The original poster of a forum post gets `OP・MOD`. Both can be turned off.

## Settings

Each tag has its own text, colour (colour picker with eyedropper) and can be shown in messages, in the member list, or both. Other options:

- Don't show extra tags on bots
- On bots, only show the permission tag (hide the APP text)
- Show the tag on yourself
- Custom colours, or Discord's APP tag colour
- Text colour for every tag

The plugin is translated in English and French, following Discord's language.

The plugin only reads members, roles and channels already loaded by Discord. It makes no network requests and does not grant permissions or publish tags to other users.
