# Component rules, with examples

How to use Bland's components correctly. Each rule has a wrong and a right example. Every prop is in `../references/components/<Name>.md`; which component does what is in `../references/using-components.md`.

## Contents

- Use the component before writing your own markup
- Variants are props, never class overrides
- Button: `type` is the look, `htmlType` the native type
- Button: `loading`, not a spinner you add
- Icon-only controls need a name
- Icons are any SVG node, sized by Bland
- Fields take `label`, `helperText` and `status`
- Modal, Sheet and Popover: `title`, `actions`, `trigger`
- Tooltip wraps one focusable element
- Toasts need a `Toaster`
- Loading regions: one `SkeletonGroup`
- Links: `Link`, and `renderLink` for routers
- Tables need a name

---

## Use the component before writing your own markup

**Wrong:**

```tsx
<span className="tag">Beta</span>
<div className="error-box">Couldn't save your changes.</div>
<a className="btn btn-primary" onClick={save}>Save</a>
```

**Right:**

```tsx
<Badge emotion="brand">Beta</Badge>
<Alert status="danger">Couldn't save your changes.</Alert>
<Button onClick={save}>Save</Button>
```

Check `../references/components.md` before writing a styled `div`, `span` or `a`.

## Variants are props, never class overrides

**Wrong:**

```tsx
<Button className="red-button">Delete</Button>
```

```css
.red-button { background: var(--surface-danger-strong); }
```

**Right:**

```tsx
<Button emotion="danger">Delete</Button>
```

`className` is for layout (margins, grid placement, width), not for a component's colors, type or size. Sizes are `size`; color meaning is `emotion` or `status`; the look is `type`.

## Button: `type` is the look, `htmlType` the native type

**Wrong:** `type` is the visual type here, so this is a submit button only by accident (it isn't one).

```tsx
<form onSubmit={save}>
  <Button type="submit">Save</Button>
</form>
```

**Right:**

```tsx
<form onSubmit={save}>
  <Button htmlType="submit">Save</Button>
  <Button type="ghost">Cancel</Button>
</form>
```

`htmlType` defaults to `button`, so no Button submits a form unless you say so. `type` is `primary`, `secondary`, `ghost` or `stroke`.

## Button: `loading`, not a spinner you add

**Wrong:**

```tsx
<Button disabled={saving}>
  {saving ? <Spinner /> : null} Save
</Button>
```

**Right:**

```tsx
<Button loading={saving} onClick={save}>Save</Button>
```

`loading` keeps the label and the width, sets `aria-busy` and ignores clicks. `loading="end"` puts the spinner on the trailing side.

## Icon-only controls need a name

**Wrong:**

```tsx
<IconButton icon={<TrashIcon />} onClick={remove} />
<Button iconStart={<GearIcon />} />
```

**Right:**

```tsx
<IconButton icon={<TrashIcon />} aria-label="Delete file" onClick={remove} />
```

A Button always has a label (`children`); without one, use `IconButton`. A Badge with only an icon also needs `aria-label`.

## Icons are any SVG node, sized by Bland

**Wrong:**

```tsx
<Button iconStart={<PlusIcon size={16} color="#fff" />}>Add</Button>
<Button icon="plus">Add</Button>
```

**Right:**

```tsx
import { Plus } from '@phosphor-icons/react';

<Button iconStart={<Plus />}>Add</Button>
```

Bland ships no icon set: pass any SVG as a React node (Phosphor, Lucide, your own). Bland sets its size from `--icon-*` and its color through `currentColor`. Don't give it a size or color. Outside a component, wrap it: `<Icon size="sm"><Plus /></Icon>`, with `label` when it means something on its own.

## Fields take `label`, `helperText` and `status`

**Wrong:**

```tsx
<label>Email</label>
<TextInput className="has-error" />
<p className="error">Enter a valid email</p>
```

**Right:**

```tsx
<TextInput label="Email" type="email" status="danger" helperText="Enter a valid email." />
```

`status="danger"` sets `aria-invalid`, and `helperText` is read with the field. With no visible label, give `aria-label`. The same props work on `TextArea`, `Dropdown`, the date and time pickers, `NumberInput` and `PinInput`. `Checkbox`, `Radio` and `Toggle` take their label as `children`.

## Modal, Sheet and Popover: `title`, `actions`, `trigger`

**Wrong:**

```tsx
<Modal open={open}>
  <h2>Delete project?</h2>
  <p>This can't be undone.</p>
  <div className="buttons">
    <Button onClick={() => setOpen(false)}>Cancel</Button>
    <Button emotion="danger" onClick={remove}>Delete</Button>
  </div>
</Modal>
```

**Right:**

```tsx
<Modal
  trigger={<Button emotion="danger" type="secondary">Delete project</Button>}
  title="Delete project?"
  description="This can't be undone."
  actions={(close) => (
    <>
      <Button emotion="danger" onClick={remove}>Delete</Button>
      <Button type="ghost" onClick={close}>Cancel</Button>
    </>
  )}
/>
```

`title` names the dialog (without one, give `aria-label`). `actions` are primary first; a function gets `close`. Pass the opener as `trigger` (focus returns to it), or control it with `open` and `onOpenChange`. Sheet and Popover take the same props.

## Tooltip wraps one focusable element

**Wrong:**

```tsx
<Tooltip text="Settings">
  <GearIcon />
</Tooltip>
<Tooltip text={<a href="/help">Learn more</a>}>
  <Button>Help</Button>
</Tooltip>
```

**Right:**

```tsx
<Tooltip text="Settings">
  <IconButton icon={<GearIcon />} aria-label="Settings" />
</Tooltip>
```

The child must be focusable and forward `ref` (every Bland control does). Keep the content text only: nothing clickable inside, since a tooltip never takes focus. For clickable content, use `Popover`.

## Toasts need a `Toaster`

**Wrong:**

```tsx
function Save() {
  const { toast } = useToaster(); // throws: no Toaster above
  …
}
```

**Right:**

```tsx
// once, around the app
<Toaster>
  <App />
</Toaster>

// anywhere inside
const { toast } = useToaster();
toast('Changes saved.', { status: 'success' });
```

For a title, a timestamp or actions, show a Notification from the same hook. Don't place one with your own fixed wrapper or timer: the `Toaster` moves it in, stacks it, announces it and counts it down.

```tsx
const { notify } = useToaster();
notify('The file is in the bin for 30 days.', {
  title: 'File deleted',
  orientation: 'vertical',
  actions: (dismiss) => <Button onClick={dismiss}>Undo</Button>,
});
```

`position` and `from` on the `Toaster` set where the stack sits and the direction it moves in from. The time only runs while someone is on the page. Pass `duration: null` when the person has to act on the message. `closePlacement` moves the close button, or hides it with `none`; with both, give the notification an action that closes it.

## Loading regions: one `SkeletonGroup`

**Wrong:**

```tsx
<div>
  <Skeleton aria-busy="true" />
  <span>Loading…</span>
  <Skeleton aria-busy="true" />
</div>
```

**Right:**

```tsx
<SkeletonGroup loading={!data}>
  {data ? (
    <ProfileCard user={data} />
  ) : (
    <>
      <Skeleton shape="circle" size="lg" />
      <Skeleton type="title-md" />
      <Skeleton type="body-md" lines={3} />
    </>
  )}
</SkeletonGroup>
```

The group sets `aria-busy` and announces "Loading" once; each Skeleton is silent. `type` is the text style the real text uses, so the layout doesn't jump when it arrives.

## Links: `Link`, and `renderLink` for routers

**Wrong:**

```tsx
<a href="/pricing" className="link">Pricing</a>
<NextLink href="/pricing" className="text-link">Pricing</NextLink>
```

**Right:**

```tsx
<Link href="/pricing">Pricing</Link>
<Link href="/pricing" renderLink={(props) => <NextLink {...props} />}>Pricing</Link>
```

`renderLink` gets every prop, `className` included: spread them all. Breadcrumb, TabBar, Sidebar, Pagination, ListItem and Logo take `renderLink` too.

## Tables need a name

**Wrong:**

```tsx
<Table>…</Table>
```

**Right:**

```tsx
<Table aria-label="Invoices">…</Table>
```

Or `aria-labelledby` pointing at a visible heading. Table scrolls sideways inside itself when its columns don't fit; don't wrap it in your own scroll container.
