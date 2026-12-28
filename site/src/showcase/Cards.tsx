// The nine cards of the Components showcase (Figma 7071:32494, in Figma's order), each a real Bland component that
// works (annotation: "All components here should be interactible."). Where a component has no press of its own
// (the Banner, the Avatar, the chat bubble), a plain button lies over it, named for what it does, so the part stays
// valid markup and the press is reachable by keyboard.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Accordion,
  Avatar,
  Badge,
  Banner,
  Button,
  Calendar,
  ChatBubble,
  Checkbox,
  CheckboxGroup,
  Chip,
  CodeText,
  Dropdown,
  Icon,
  InlinePicker,
  Menu,
  NumberInput,
  ProgressBar,
  ProgressWizard,
  SectionTabs,
  Toaster,
  useToaster,
  FileUpload,
  Indicator,
  PinInput,
  Pagination,
  Pill,
  Radio,
  RadioGroup,
  SegmentedBar,
  Slider,
  TextInput,
  Toggle,
  Tooltip,
  type FileUploadFile,
  type IndicatorEmotion,
  type BadgeType,
  type MessageStatus,
} from '../../../src';
import { CaretDownIcon, ClockIcon, SmileyIcon, StickerIcon, WarningIcon } from '../../../src/icons';
// The docs site's own demo photo (Avatar page), so both show the same one.
import portrait from '../../../playground/assets/avatar-portrait.jpg';

/** The Banner's icons, one per press: the danger status's own first, then any SVG. */
const BANNER_ICONS: { icon: ReactNode; name: string }[] = [
  { icon: <WarningIcon />, name: 'warning' },
  { icon: <SmileyIcon />, name: 'smiley' },
  { icon: <StickerIcon />, name: 'sticker' },
  { icon: <ClockIcon />, name: 'clock' },
];

function BannerCard() {
  const [at, setAt] = useState(0);
  const next = BANNER_ICONS[(at + 1) % BANNER_ICONS.length]!;
  return (
    <div className="showcase__tap showcase__fill">
      <Banner status="danger" orientation="vertical" title="Payment failed" icon={BANNER_ICONS[at]!.icon}>
        Tap to swap icons
      </Banner>
      <button type="button" className="showcase__tap-target" aria-label={`Use the ${next.name} icon`} onClick={() => setAt((i) => (i + 1) % BANNER_ICONS.length)} />
    </div>
  );
}

function ButtonCard({ loadingMs }: { loadingMs: number }) {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = window.setTimeout(() => setLoading(false), loadingMs);
    return () => clearTimeout(t);
  }, [loading, loadingMs]);
  // Figma's xs brand primary, full width.
  return (
    <Button size="xs" emotion="brand" type="primary" loading={loading} onClick={() => setLoading(true)}>
      Click me
    </Button>
  );
}

const DIAL_CODES = [
  { id: '+1', label: 'United States (+1)' },
  { id: '+44', label: 'United Kingdom (+44)' },
  { id: '+234', label: 'Nigeria (+234)' },
  { id: '+91', label: 'India (+91)' },
];

/** A Text Input whose leading add-on opens a Menu. */
function InputCard() {
  const [code, setCode] = useState('+1');
  return (
    <TextInput
      className="showcase__fill"
      size="sm"
      type="tel"
      label="Phone number"
      placeholder="555 0100"
      leading={
        <Menu items={DIAL_CODES} aria-label="Country code" selectionMode="single" selectedKeys={[code]} onSelectionChange={([id]) => id && setCode(id)}>
          <button type="button" className="showcase__leading bland-focus-ring" aria-label={`Country code ${code}`}>
            {code}
            <Icon size="xs">
              <CaretDownIcon />
            </Icon>
          </button>
        </Menu>
      }
    />
  );
}

const SEGMENTS = [
  { id: 'one', label: 'Tab' },
  { id: 'two', label: 'Tab' },
  { id: 'three', label: 'Tab' },
];

/** The Avatar's status, one per press: Indicator dots in its bottom slot. */
const PRESENCE: { emotion: IndicatorEmotion; name: string }[] = [
  { emotion: 'success', name: 'Online' },
  { emotion: 'warning', name: 'Away' },
  { emotion: 'danger', name: 'Busy' },
  { emotion: 'neutral', name: 'Offline' },
];

function AvatarCard() {
  const [at, setAt] = useState(0);
  const now = PRESENCE[at]!;
  const next = PRESENCE[(at + 1) % PRESENCE.length]!;
  // The docs site's default Avatar (Godwin 2026-12-28): the photo, a count on top, a status at the bottom.
  return (
    <div className="showcase__tap showcase__tap--round">
      <Avatar
        size="xl"
        src={portrait}
        initials="AL"
        alt={`Ada Lovelace, ${now.name}`}
        topSlot={
          <Indicator ring size="lg" emotion="danger">
            3
          </Indicator>
        }
        bottomSlot={<Indicator ring size="lg" emotion={now.emotion} />}
      />
      <button type="button" className="showcase__tap-target" aria-label={`Set status to ${next.name}`} onClick={() => setAt((i) => (i + 1) % PRESENCE.length)} />
    </div>
  );
}

const CHECKS = ['Design', 'Code', 'Docs'];

const fileSize = (bytes: number) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);

/** Picked or dropped files become rows that climb to done; nothing is sent anywhere. One row at a time fits the card. */
function UploadCard({ stepMs }: { stepMs: number }) {
  const [files, setFiles] = useState<FileUploadFile[]>([]);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const onFilesAdd = (added: File[]) => {
    const file = added[added.length - 1];
    if (!file) return;
    clearInterval(timer.current);
    const id = `${Date.now()}`;
    setFiles([{ id, name: file.name, type: file.type, size: fileSize(file.size), status: 'uploading', progress: 0 }]);
    timer.current = window.setInterval(() => {
      setFiles((list) =>
        list.map((f) => {
          if (f.id !== id) return f;
          const progress = (f.progress ?? 0) + 25;
          if (progress < 100) return { ...f, progress };
          clearInterval(timer.current);
          return { ...f, progress: 100, status: 'success' };
        }),
      );
    }, stepMs);
  };
  return (
    <FileUpload
      className="showcase__fill"
      layout="inline"
      title="Upload file"
      instruction="Drop files here or click to upload"
      files={files}
      onFilesAdd={onFilesAdd}
      onRemove={() => {
        clearInterval(timer.current);
        setFiles([]);
      }}
    />
  );
}

const DELIVERY: MessageStatus[] = ['sent', 'delivered', 'seen'];

function ChatCard() {
  const [at, setAt] = useState(0);
  const next = DELIVERY[(at + 1) % DELIVERY.length]!;
  return (
    <div className="showcase__tap">
      <ol className="showcase__chat" aria-label="Messages">
        <ChatBubble who="sender" time="9:41 AM" status={DELIVERY[at]}>
          I am a chat bubble 🫧
        </ChatBubble>
      </ol>
      <button type="button" className="showcase__tap-target" aria-label={`Mark as ${next}`} onClick={() => setAt((i) => (i + 1) % DELIVERY.length)} />
    </div>
  );
}

/** The nine cards, Figma's reading order; `top` cards start at the top of their card (Figma's calendar and upload). */
export function cards({ buttonLoadingMs, uploadStepMs }: { buttonLoadingMs: number; uploadStepMs: number }): { id: string; top?: boolean; node: ReactNode }[] {
  return [
    { id: 'banner', node: <BannerCard /> },
    { id: 'calendar', top: true, node: <Calendar size="sm" aria-label="Date" /> },
    { id: 'button', node: <ButtonCard loadingMs={buttonLoadingMs} /> },
    { id: 'input', node: <InputCard /> },
    { id: 'segments', node: <SegmentedBar className="showcase__fill" aria-label="Tabs" name="showcase-tabs" items={SEGMENTS} defaultValue="one" /> },
    { id: 'avatar', node: <AvatarCard /> },
    {
      id: 'checkboxes',
      node: (
        <CheckboxGroup className="showcase__fill" type="card" label="What you need">
          {CHECKS.map((need, i) => (
            <Checkbox key={need} defaultChecked={i === 0}>
              {need}
            </Checkbox>
          ))}
        </CheckboxGroup>
      ),
    },
    { id: 'upload', node: <UploadCard stepMs={uploadStepMs} /> },
    { id: 'chat', node: <ChatCard /> },
  ];
}

const TOPICS = ['Design', 'Code', 'Docs'];
const STATUSES = ['Prospect', 'Active', 'Past'];
const PLANS = [
  { id: 'free', label: 'Free' },
  { id: 'pro', label: 'Pro' },
  { id: 'team', label: 'Team' },
];

/**
 * The second set, behind the toolbar's switcher (Godwin 2026-11-09): nine more real components that work, chosen to
 * sit in a card as Figma's do (no Figma frame for them).
 */
export function moreCards(): { id: string; top?: boolean; node: ReactNode }[] {
  return [
    { id: 'toggle', node: <Toggle defaultChecked>Notifications</Toggle> },
    { id: 'slider', node: <Slider className="showcase__fill" size="md" track="inset" labels showValue grip tooltip aria-label="Volume" defaultValue={40} /> },
    {
      id: 'pills',
      node: (
        <div className="showcase__row" role="group" aria-label="Topics">
          {TOPICS.map((topic, i) => (
            <Pill key={topic} defaultSelected={i === 0}>
              {topic}
            </Pill>
          ))}
        </div>
      ),
    },
    { id: 'inline-picker', node: <InlinePicker className="showcase__fill" label="Status" options={STATUSES} defaultValue="Active" /> },
    { id: 'pagination', node: <Pagination pageCount={4} defaultPage={2} /> },
    {
      id: 'tooltip',
      node: (
        <Tooltip text="Tooltips name what they point at" placement="top">
          <Button size="sm" emotion="brand" type="secondary">
            Hover me
          </Button>
        </Tooltip>
      ),
    },
    {
      id: 'radios',
      node: (
        <RadioGroup className="showcase__fill" type="card" label="Plan" defaultValue="pro">
          {PLANS.map((plan) => (
            <Radio key={plan.id} value={plan.id}>
              {plan.label}
            </Radio>
          ))}
        </RadioGroup>
      ),
    },
    { id: 'code', node: <PinInput label="Verification code" length={4} /> },
    {
      id: 'accordion',
      node: (
        <Accordion className="showcase__fill" title="What is Bland?">
          A design system you make your own: your brand, your fonts, light and dark.
        </Accordion>
      ),
    },
  ];
}

const FRAMEWORKS = [
  { id: 'react', label: 'React' },
  { id: 'vue', label: 'Vue' },
  { id: 'svelte', label: 'Svelte' },
];
const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'code', label: 'Code' },
  { id: 'props', label: 'Props' },
];
const STEPS = [
  { title: 'Pick a brand', description: 'Any color works' },
  { title: 'Set the fonts', description: 'Or keep Inter' },
  { title: 'Build', description: 'Every part follows' },
];
const TAGS = ['Tokens', 'Themes', 'Fonts'];
const BADGE_TYPES: BadgeType[] = ['secondary', 'primary', 'outline'];
const PROGRESS = [40, 65, 90, 100, 15];

function NotificationButton() {
  const { notify } = useToaster();
  return (
    <Button
      size="sm"
      emotion="brand"
      type="secondary"
      onClick={() => notify('Notifications look like this.', { status: 'success', orientation: 'vertical', title: 'Changes saved' })}
    >
      Show a notification
    </Button>
  );
}

function WizardCard() {
  const [current, setCurrent] = useState(1);
  const done = current === STEPS.length;
  return (
    <div className="showcase__tap">
      <ProgressWizard orientation="vertical" style="connector" steps={STEPS} current={current} aria-label="Setup" />
      <button
        type="button"
        className="showcase__tap-target"
        aria-label={done ? 'Start the steps again' : `Finish step ${current + 1}`}
        onClick={() => setCurrent((i) => (i + 1) % (STEPS.length + 1))}
      />
    </div>
  );
}

function ChipsCard() {
  const [tags, setTags] = useState(TAGS);
  if (!tags.length)
    return (
      <Button size="sm" emotion="brand" type="ghost" onClick={() => setTags(TAGS)}>
        Bring the chips back
      </Button>
    );
  return (
    <div className="showcase__stack">
      {tags.map((tag) => (
        <Chip key={tag} size="md" onRemove={() => setTags((all) => all.filter((t) => t !== tag))}>
          {tag}
        </Chip>
      ))}
    </div>
  );
}

function BadgesCard() {
  const [at, setAt] = useState(0);
  const next = BADGE_TYPES[(at + 1) % BADGE_TYPES.length]!;
  return (
    <div className="showcase__tap">
      <div className="showcase__stack">
        {(['brand', 'success', 'warning', 'danger'] as const).map((emotion) => (
          <Badge key={emotion} emotion={emotion} type={BADGE_TYPES[at]}>
            {emotion[0]!.toUpperCase() + emotion.slice(1)}
          </Badge>
        ))}
      </div>
      <button type="button" className="showcase__tap-target" aria-label={`Show ${next} badges`} onClick={() => setAt((i) => (i + 1) % BADGE_TYPES.length)} />
    </div>
  );
}

function ProgressCard() {
  const [at, setAt] = useState(0);
  const value = PROGRESS[at]!;
  return (
    <div className="showcase__tap showcase__fill">
      <ProgressBar size="lg" valuePlacement="inside" label="Storage" value={value} status={value === 100 ? 'success' : 'default'} />
      <button type="button" className="showcase__tap-target" aria-label="Fill the bar" onClick={() => setAt((i) => (i + 1) % PROGRESS.length)} />
    </div>
  );
}

/** The third set (Godwin 2026-11-09): nine more, each working, chosen to sit in a card. */
export function lastCards(): { id: string; top?: boolean; node: ReactNode }[] {
  return [
    { id: 'dropdown', node: <Dropdown className="showcase__fill" label="Framework" items={FRAMEWORKS} defaultValue="react" /> },
    { id: 'tabs', node: <SectionTabs className="showcase__fill" aria-label="Sections" items={SECTIONS} /> },
    {
      id: 'notification',
      node: (
        <Toaster>
          <NotificationButton />
        </Toaster>
      ),
    },
    { id: 'progress', node: <ProgressCard /> },
    { id: 'chips', node: <ChipsCard /> },
    { id: 'badges', node: <BadgesCard /> },
    { id: 'code-text', node: <CodeText size="md" copyable>
          npm install bland-ui
        </CodeText> },
    { id: 'number', node: <NumberInput className="showcase__fill" label="Guests" defaultValue={2} min={0} max={10} /> },
    { id: 'wizard', node: <WizardCard /> },
  ];
}
