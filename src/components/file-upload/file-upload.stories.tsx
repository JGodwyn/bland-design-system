import { useEffect, useRef, useState } from 'react';
import type { Story } from '../../../playground/story';
import { FileUpload, type FileUploadFile, type FileUploadProps } from './FileUpload';

/** Figma's master width, file-upload/width; the component itself fills its container. */
const frame = { width: 'var(--file-upload-width)', maxWidth: '100%' };

const rows: FileUploadFile[] = [
  { id: 'a', name: 'Moodboard.jpg', status: 'uploading', progress: 40 },
  { id: 'e', name: 'Interview.mp3', status: 'uploading' },
  { id: 'b', name: 'Brand guidelines.pdf', status: 'uploaded', size: '840 KB' },
  { id: 'c', name: 'Logo.svg', status: 'success', size: '12 KB' },
  { id: 'd', name: 'Launch video.mov', status: 'danger' },
  { id: 'f', name: 'Raw footage.mov', status: 'danger', description: 'File is over the 10 MB limit.', retry: false },
  { id: 'g', name: 'Assets.zip', status: 'uploaded', size: '24 MB' },
  { id: 'h', name: 'Handoff.fig', status: 'uploaded', size: '6.4 MB' },
];

/** Stand-in pictures, drawn here so the stories load nothing. */
const picture = (from: string, to: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><circle cx="56" cy="26" r="9" fill="#fff" fill-opacity=".85"/><path d="M0 66 26 38l18 18 12-10 24 22v12H0z" fill="#10203c" fill-opacity=".55"/></svg>`,
  )}`;

const tiles: FileUploadFile[] = [
  { id: 'a', name: 'Dunes.jpg', status: 'uploading', progress: 40, preview: picture('#f7b267', '#f25c54') },
  { id: 'b', name: 'Lake.jpg', status: 'uploaded', preview: picture('#90c8f8', '#3a6ea5') },
  { id: 'c', name: 'Forest.jpg', status: 'danger', preview: picture('#b7e4c7', '#2d6a4f') },
  { id: 'd', name: 'Brand guidelines.pdf', status: 'uploaded' },
  { id: 'e', name: 'Interview.mp3', status: 'uploading' },
];

const longName: FileUploadFile[] = [
  {
    id: 'long',
    name: 'Quarterly product review with every appendix and the final sign off notes.pdf',
    size: '4.2 MB',
    description: 'The name stays on one line. A description under it wraps onto as many lines as it needs.',
  },
];

const size = (bytes: number) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);

type UploaderProps = Pick<FileUploadProps, 'layout' | 'view' | 'multiple' | 'disabled'> & {
  title: string;
  description: string;
  fileTypes: string;
  retry: boolean;
};

/** The live demo: picked or dropped files "upload" over two seconds, turn green, then settle. The failed one can be tried again. */
function Uploader({ title, description, fileTypes, retry, ...props }: UploaderProps) {
  const [files, setFiles] = useState<FileUploadFile[]>([
    { id: 'b', name: 'Lake.jpg', size: '840 KB', preview: tiles[1]!.preview },
    { id: 'd', name: 'Forest.jpg', size: '1.2 MB', status: 'danger', preview: tiles[2]!.preview },
  ]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearInterval), []);

  const set = (id: string, change: Partial<FileUploadFile>) =>
    setFiles((list) => list.map((f) => (f.id === id ? { ...f, ...change } : f)));

  const upload = (id: string) => {
    let progress = 0;
    set(id, { status: 'uploading', progress });
    const timer = window.setInterval(() => {
      progress += 25;
      if (progress < 100) return set(id, { progress });
      clearInterval(timer);
      set(id, { status: 'success' });
      timers.current.push(window.setTimeout(() => set(id, { status: 'uploaded' }), 2000));
    }, 500);
    timers.current.push(timer);
  };

  const onFilesAdd = (added: File[]) => {
    const next = added.map((file, i) => ({
      id: `${Date.now()}-${i}`,
      name: file.name,
      type: file.type,
      size: size(file.size),
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    }));
    setFiles((list) => [...list, ...next]);
    next.forEach((file) => upload(file.id));
  };

  return (
    <FileUpload
      {...props}
      title={title}
      description={description || undefined}
      fileTypes={fileTypes || undefined}
      files={files}
      onFilesAdd={onFilesAdd}
      onRetry={retry ? upload : undefined}
      onRemove={(id) => setFiles((list) => list.filter((f) => f.id !== id))}
    />
  );
}

/** Shows the drag-over state by sending the zone a real dragenter carrying a file. */
function DragOver() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const zone = ref.current?.querySelector('.bland-file-upload__dropzone');
    if (!zone) return;
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['x'], 'photo.png', { type: 'image/png' }));
    zone.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer }));
  }, []);
  return (
    <div ref={ref} style={frame}>
      <FileUpload title="Upload file" fileTypes="SVG, PNG, JPG, or GIF" />
    </div>
  );
}

/** Used by the behaviour tests: added files become uploaded rows; rejected drops are counted. */
function Live() {
  const [files, setFiles] = useState<FileUploadFile[]>([]);
  const [rejected, setRejected] = useState(0);
  return (
    <div style={frame} data-testid="live">
      <FileUpload
        title="Images"
        fileTypes="PNG or JPG"
        accept="image/png,.jpg"
        multiple
        files={files}
        onFilesAdd={(added) =>
          setFiles((list) => [...list, ...added.map((f) => ({ id: f.name, name: f.name, type: f.type, size: size(f.size) }))])
        }
        onFilesReject={(list) => setRejected((n) => n + list.length)}
        onRemove={(id) => setFiles((list) => list.filter((f) => f.id !== id))}
      />
      <span className="pg-label" data-testid="rejected">
        Rejected: {rejected}
      </span>
    </div>
  );
}

/** Used by the behaviour tests: trying again uploads for a moment, succeeds, then settles. */
function Retry({ view }: Pick<FileUploadProps, 'view'>) {
  const [status, setStatus] = useState<FileUploadFile['status']>('danger');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (next: FileUploadFile['status'], ms: number) => timers.current.push(window.setTimeout(() => setStatus(next), ms));
  return (
    <div style={frame} data-testid={`retry-${view}`}>
      <FileUpload
        title="Upload file"
        view={view}
        files={[{ id: 'r', name: 'Forest.jpg', size: '1.2 MB', status, preview: tiles[2]!.preview }]}
        onRemove={() => {}}
        onRetry={() => {
          setStatus('uploading');
          later('success', 1500);
          later('uploaded', 3000);
        }}
      />
    </div>
  );
}

export default {
  title: 'File Upload',
  description:
    'A drop zone where people pick or drag files, and the files they added, as a list or thumbnails. Your app does the upload and passes back how each file is doing.',
  usage: [
    '`onFilesAdd` gets the picked or dropped files. Files that don\'t match `accept` go to `onFilesReject`.',
    'Show each file in `files` with its `status`: `uploading` (with `progress` when you know it), `uploaded`, `success` or `danger`.',
    '`success` turns the row green with a check. Set the status to `uploaded` after a moment and both fade out together.',
    'Pass `onRetry` so people can tap a failed file to try again. Set `retry: false` on a file when trying again can\'t help, and say why in its `description`.',
    'For pictures, use `view="thumbnails"` and give each file a `preview` URL. A tile only shows that a file failed, so use the list when the reason matters.',
  ],
  whenToUse: [
    'People add one or more files from their device.',
    'They need to see how each upload is going, and take a file out again.',
  ],
  whenNotToUse: [
    'To change a single picture, such as an avatar, a Button that opens the file picker is enough.',
    'For files that are already in your app, use ListItem rows.',
  ],
  variants: {
    props: { layout: ['centered', 'inline'], view: ['list', 'thumbnails'], disabled: [false, true] },
    height: 520,
    render: ({ layout, view, disabled }) => (
      <div style={frame}>
        <FileUpload title="Upload files" layout={layout} view={view} fileTypes="SVG, PNG, JPG, or GIF" multiple disabled={disabled} files={view === 'thumbnails' ? tiles : rows} onRemove={() => {}} onRetry={() => {}} />
      </div>
    ),
  },
  components: ['FileUpload'],
  demo: {
    component: 'FileUpload',
    height: 480,
    args: {
      title: 'Upload file',
      description: '',
      fileTypes: 'SVG, PNG, JPG, or GIF',
      layout: 'centered',
      view: 'list',
      retry: true,
      multiple: true,
      disabled: false,
    },
    controls: {
      title: { kind: 'text' },
      description: { kind: 'text' },
      fileTypes: { kind: 'text' },
      instruction: false,
      accept: false,
      name: false,
      filesLabel: false,
      failedText: false,
      retryText: false,
      retry: { kind: 'boolean' },
    },
    needs: {
      view: { prop: 'disabled', value: false },
      retry: { prop: 'disabled', value: false },
      multiple: { prop: 'disabled', value: false },
    },
    render: (args) => (
      <div style={frame}>
        <Uploader {...(args as unknown as UploaderProps)} />
      </div>
    ),
    code: ({ description, fileTypes, retry, ...args }) => ({
      ...args,
      ...(description ? { description } : {}),
      ...(fileTypes ? { fileTypes } : {}),
      files: '{files}',
      onFilesAdd: '{upload}',
      onRemove: '{remove}',
      ...(retry ? { onRetry: '{upload}' } : {}),
    }),
  },
  render: () => (
    <>
      <div className="pg-stack">
        <span className="pg-label"><code>title</code> and <code>fileTypes</code></span>
        <div style={frame}>
          <FileUpload title="Upload file" fileTypes="SVG, PNG, JPG, or GIF" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>description</code>, no <code>fileTypes</code></span>
        <div style={frame}>
          <FileUpload title="Attachments" description="Add the files your reviewer needs" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">No <code>title</code>: name it with <code>aria-label</code></span>
        <div style={frame}>
          <FileUpload aria-label="Upload file" fileTypes="PDF up to 10 MB" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>layout="inline"</code>, and with text that wraps</span>
        <div style={frame}>
          <FileUpload title="Upload file" layout="inline" fileTypes="SVG, PNG, JPG, or GIF" />
        </div>
        <div style={{ ...frame, width: 'var(--file-upload-width)', maxWidth: 'var(--empty-state-width-sm)' }}>
          <FileUpload aria-label="Upload file" layout="inline" fileTypes="SVG, PNG, JPG, GIF, WEBP, HEIC, or PDF up to 10 MB" />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">While files are dragged over the zone</span>
        <DragOver />
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>files</code>: <code>uploading</code> with and without <code>progress</code>, <code>uploaded</code>, <code>success</code>, <code>danger</code> with <code>onRetry</code>, and one with <code>retry: false</code></span>
        <div style={frame} data-testid="rows">
          <FileUpload title="Upload file" fileTypes="SVG, PNG, JPG, or GIF" files={rows} onRemove={() => {}} onRetry={() => {}} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>view="thumbnails"</code>: files without a <code>preview</code> show their icon and name</span>
        <div style={frame} data-testid="tiles">
          <FileUpload title="Upload file" fileTypes="SVG, PNG, JPG, or GIF" view="thumbnails" files={tiles} onRemove={() => {}} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: tap the failed file to try again</span>
        <Retry view="list" />
        <Retry view="thumbnails" />
      </div>

      <div className="pg-stack">
        <span className="pg-label">A long filename truncates with an ellipsis</span>
        <div style={frame}>
          <FileUpload title="Upload file" files={longName} onRemove={() => {}} />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>disabled</code> also hides the file list</span>
        <div style={frame}>
          <FileUpload title="Upload file" fileTypes="SVG, PNG, JPG, or GIF" files={rows} disabled />
        </div>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: pick or drop PNG or JPG images</span>
        <Live />
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the ring shows when people tab to it (turned on here to show it)</span>
        <div className="pg-focus" style={frame}>
          <FileUpload title="Upload file" files={rows.slice(2)} onRemove={() => {}} onRetry={() => {}} />
          <FileUpload title="Upload photos" view="thumbnails" files={tiles.slice(0, 3)} onRemove={() => {}} onRetry={() => {}} />
        </div>
      </div>
    </>
  ),
} satisfies Story;
