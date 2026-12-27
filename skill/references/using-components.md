# Using Bland's components

Props for every component are in `components.md`, generated from the package. This file is about choosing and combining them.

## Which component

| You need | Use |
| --- | --- |
| An action | `Button` (`emotion` brand, neutral, danger, success, warning; `type` primary, secondary, ghost, stroke); `IconButton` when there is no label |
| Related actions side by side, or a split button (an action plus a caret Menu) | `ButtonGroup` |
| A text link | `Link` |
| A field | `TextInput`, `TextArea`, `SearchInput`, `NumberInput` (quantities, prices), `PinInput` (one-time codes), `Dropdown` (basic, filterable, multi-select, with `searchable` for a long one), `DatePicker`, `DateRangePicker`, `TimePicker`, `Slider`, `FileUpload` |
| One value in a settings or properties panel, changed in place | `InlinePicker`, in an `InlinePickerGroup` |
| On/off that applies at once | `Toggle`; in a form people submit, `Checkbox` |
| Options that need a line of explanation each | `RadioGroup` or `CheckboxGroup` with `type="card"` (or `type="list"` on a gray page), and `description` on each option |
| One of a few | `RadioGroup`, `SegmentedBar`, or `PillTabs` / `Pill` for filters |
| A list of actions from a button | `Menu` |
| A small panel of content beside a button (profile, Share, a few filters) | `Popover` (not modal) |
| A decision that needs an answer | `Modal` |
| A panel from a screen edge (details, editing, filters, phone navigation) | `Sheet` |
| A hint on hover or focus | `Tooltip` (text only, nothing clickable inside) |
| Feedback tied to a field | `Alert` (`status`, `size`; `neutral` for a quiet note) |
| A message about a page or section | `Banner` |
| Feedback after an action | `Toast` or `Notification` (through `useToaster`: `toast()`, `notify()`) |
| Loading with a known layout | `Skeleton` inside a `SkeletonGroup` |
| Loading with no known layout or length | `Spinner` |
| Known progress | `ProgressBar` (no `value` while the length is unknown; `meter` for an amount against a limit, such as storage used); steps of a flow, `ProgressWizard` (`orientation="vertical"` for steps down the side of a page, `"auto"` to go vertical on phones) |
| Navigation | `Sidebar` (no phone layout), `TabBar` (a bottom bar sized for phones), `Breadcrumb`, `SectionTabs`, `Pagination` |
| Content switching | `SectionTabs`, `PillTabs`, `FileTabs`, `SegmentedBar`, `Accordion` |
| Data | `Table` and its parts, `ListItem`, `PaginationTable` |
| People and status | `Avatar`, `AvatarGroup`, `Badge`, `Indicator`, `Chip` |
| Nothing to show | `EmptyState` |
| Code | `CodeSnippet`, `CodeText` |
| Chat | `ChatBubble`, `ChatListItem`, `ChatNavbar`, `ChatMessageBar` |
| A scrolling area | `ScrollArea` |
| An icon from your icon set | `Icon` wraps it at Bland's sizes |
| The Bland logo itself | `Logo` (not for a project's own name: a project with another name draws its own logo) |

## Rules per component

- **Variants are props** (`size`, `emotion`, `type`, `status`). Defaults are usually sm or md; check `components.md`. Never restyle a component's internals with class overrides.
- **Button**: `type` is the visual type; the native button type is `htmlType` (default `button`, so it never submits a form by accident). `loading` keeps the label and ignores clicks. `xs` is below the comfortable touch target.
- **ButtonGroup**: give it `aria-label`; set `size` on the group and the same `type` on every button. A split button is a Button, then an IconButton with `CaretDownIcon` inside a `Menu`. Ghost buttons need a `ButtonGroupSeparator` between them (it sizes itself to the buttons); stroke and filled ones don't. Set `disabled` on a button as usual; the group keeps its outline. No TextInput or Dropdown inside a group yet. To pick one of several options, use SegmentedBar or PillTabs.
- **AvatarGroup**: overlapping avatars for a team or the people on a doc. Pass `items` (`{ id, alt, src, initials }`, `alt` required), name the group with `aria-label`, `max` folds the rest into a "+N" read as "N more". `stack="first"` (default) or `"last"` only picks which avatar is on top. On a surface other than `--surface-100`, set `--bland-avatar-group-ring` to that surface token. Not interactive.
- **FileUpload**: your code uploads and keeps the `files` array; Bland draws it. Put the size in `size` and the file's MIME type in `type` (it picks the icon), and the reason a file failed in its `description`. Leave `progress` out when you can't tell how far it got. Set `success` when a file is done, then `uploaded` about two seconds later: the green and the check fade out together. Pass `onRetry` so people can tap a failed file to try again, and `retry: false` on a file where that can't help. For pictures use `view="thumbnails"` with `preview: URL.createObjectURL(file)`, and revoke the URL when the file goes; a tile doesn't show why a file failed, so use the list when the reason matters.
- **Toast**: `type="secondary"` (`toast(message, { type: 'secondary' })`) is the light, bordered version in the status color; the default `primary` is the solid one.
- **Banner**: `status="neutral"` for a message with no urgency (Toast and Notification don't take it); `colored` for more weight. With a title or long text and Buttons, or on a phone, use `orientation="vertical"`; there `iconPlacement="top"` moves the icon strip across the top. Keep 2px free around it for its outline: don't put it flush inside an `overflow: hidden` box.
- **Banner and Notification actions**: the primary Button, then a `type="stroke"` Button. A button's `emotion` follows what it does (`brand` by default, `danger` for a destructive action), not the message's status.
- **Icons**: pass any SVG node to `icon`, `iconStart`, `iconEnd`, `leading` and the like; Bland sizes and colors it. Icons beside a label are decorative. Icon-only controls (`IconButton`, a Badge with only an icon) need `aria-label`.
- **Link**: inside running text leave `size` off (it takes the text's font) and keep `underline="always"`. A link on its own gets a `size` and may use `underline="hover"`. `color="inherit"` for footers, legal text and brand fills. `target="_blank"` adds the external mark and a screen reader hint by itself.
- **Routers**: Link, Breadcrumb, TabBar, Sidebar, Pagination, ListItem and Logo take `renderLink` to render the project's router link (keep the `className` it passes).
- **Modal, Sheet, Popover** share their parts: `title`, `description`, `children` (the one body slot) and `actions` (primary first; a function gets `close`). Pass the opener as `trigger`, or control them with `open` / `defaultOpen` / `onOpenChange`. Popover's title and actions are off until passed; use sm Buttons in its `actions`.
- **Sheet**: `side="end"` (default), `"start"` or `"bottom"`; `end` and `start` follow the reading direction. `floating` detaches it from the screen edges. Use Modal instead for a decision.
- **Forms**: every field takes `label` and `helperText`, and `status` (danger sets `aria-invalid`). Without a visible label, give an `aria-label`. Link an Alert to its field with `aria-describedby`.
- **Dropdown and Menu**: group long lists in Dropdown and Menu under headings with `{ id, heading, items }` entries in `items`; every id, a group's included, is unique. Add `searchable` to a multi-select Dropdown with more than about ten options; translate `searchPlaceholder`, `noResultsText` and `clearLabel` in a product that isn't in English. An open list stops at 9.5 rows (380px at md), or sooner when the page has less room, then scrolls; for another height set `--bland-menu-max-height` on `:root` or on one Dropdown or Menu, never `max-height` on `.bland-menu` (it would run off the page).
- **Fields without a border**: `border={false}` on TextInput, SearchInput, TextArea, NumberInput, PinInput, Dropdown, DatePicker, DateRangePicker, TimePicker or ChatMessageBar drops the resting border, so the fill alone marks the field. Use it for one placement (a search in a header or toolbar, a field in a table cell or on its own panel), not for a whole form; keep a visible label. A `status` still draws its colored border.
- **InlinePicker**: pass `options` (strings, or `{ id, label }`), or your own content as `children` with `value` set to the text the row shows; a function child gets `close`. `marker={false}` hides the arrows, an icon replaces them (not a check: every option would look selected). `searchable` for long lists. `InlinePickerGroup` keeps one row open and sets the `size` of all. In a form people submit, use Dropdown: InlinePicker has no form field.
- **Toggle**: `size="sm"` is under the touch target: dense layouts only, with a label beside it. `shape` is `square` (default) or `round`: use one shape across a product.
- **Skeleton**: one `SkeletonGroup` per loading region carries `aria-busy` and the single "Loading" announcement; skeletons inside it are silent. `type` is the text style the real text uses, `shape="circle"` with the Avatar's `size`, `shape="rect"` with the image's height. Set `loading={false}` on the group and render the content when it arrives. Never put `aria-busy` or a Loading text on each skeleton.
- **Spinner**: give `label` saying what is loading (`showLabel` to show it). `decorative` inside a loading Button or an `aria-busy` region.
- **Tooltip**: wraps one focusable element that forwards `ref` (every Bland control does). Keep its content non-interactive.
- **Table**: give it `aria-label` or `aria-labelledby`. It scrolls sideways inside itself when its columns don't fit. It draws its own tray (see-through, so it shows on the page, a gray page or a card; rounded corners, the header around the rows' card, which has its own thin border; `border` adds one around the tray); inside a card or panel set `flush` so the rows run edge to edge.
- **Sidebar**: the minimized rail opens over the page, past its own box, so no ancestor may clip it (`overflow: hidden`) narrower than `--sidebar-width`. For a product logo in the rail, pass `top` as `({ rail }) => (rail ? <Mark /> : <Logo />)`. It has no phone layout. `selectedStyle="raised"` for a white current row instead of the brand tint, `floating` to float it off the screen edges (it takes 8px more width), `border={false}` on a gray page.
- **ProgressBar**: leave `value` out while you can't tell how far along it is (the fill slides). For another height set `--bland-progress-height` to a token, or pick `size` (default `sm`, up to `xl`). `valuePlacement` `"inside"` and `"after"` fall back to `"end"` on `sm`, and `"none"` hides the value; `status="success"` fills the bar; `"bubble"` takes no room, so leave space above the bar. For storage used or a quota pass `meter`, set `status="danger"` yourself past your limit and put the amount in `helperText`.
- **ChatBubble audio**: the project owns the `<audio>` element and its playback; the bubble only draws it (`playing`, `onPlayingChange`, `progress`, `duration`).
- **Copy buttons** (CodeSnippet, CodeText) work on plain-http pages too.
- **Disabled** is the native `disabled` prop, drawn with the disabled tokens.

## Accessibility you get, and what you still give

Bland handles keyboard behaviour, focus, roles and screen reader names inside its components (React Aria where needed). You still give: visible labels or `aria-label`s, `aria-label` on icon-only controls, a heading level that fits the page (`titleAs`), `alt` on images, and `aria-describedby` from a field to its Alert.
