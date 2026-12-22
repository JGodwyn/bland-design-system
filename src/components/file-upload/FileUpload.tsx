import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { useVisuallyHidden } from 'react-aria';
import {
  ArchiveIcon,
  CheckCircleIcon,
  FileArrowUpIcon,
  ImageIcon,
  MusicNoteIcon,
  PaperclipIcon,
  UploadSimpleIcon,
  VideoIcon,
  WarningDiamondIcon,
  XIcon,
} from '../../icons';
import { Icon } from '../icon/Icon';
import { Spinner } from '../spinner/Spinner';
import './file-upload.css';

/** `Status`. */
export type FileUploadStatus = 'uploading' | 'uploaded' | 'success' | 'danger';

/** `Layout`: the drop zone's icon above its text, or beside it. */
export type FileUploadLayout = 'centered' | 'inline';

/** `View`: the files as rows, or as small tiles. */
export type FileUploadView = 'list' | 'thumbnails';

/** One file (Figma `_file-upload-progress` as a row, `_file-upload-thumbnail` as a tile). */
export interface FileUploadFile {
  /** Stable key, passed back to `onRemove` and `onRetry`. */
  id: string;
  /** One line, truncated with an ellipsis. */
  name: string;
  /**
   * uploading shows how far it got; uploaded shows the size; success adds a green check and turns the row green,
   * until you set the status back to uploaded; danger turns it red and says what went wrong. Defaults to uploaded.
   */
  status?: FileUploadStatus;
  /** The file's size, at the end of an uploaded or success row. */
  size?: ReactNode;
  /** A line under the name. On a danger file, why the upload failed (default `failedText`). */
  description?: ReactNode;
  /** Upload progress from 0 to 100, as a ring while `status` is uploading. Leave it out when you can't tell: a spinner shows. */
  progress?: number;
  /** The file's MIME type, such as `file.type`. With the name's extension, it picks the default icon. */
  type?: string;
  /**
   * An icon for the file. Defaults to one picked from `type` and the name's extension: a picture for images,
   * a film for video, a note for audio, a box for archives, a page for documents, a paperclip for anything else.
   */
  icon?: ReactNode;
  /** In thumbnails: the URL of the picture that fills the tile, such as `URL.createObjectURL(file)`. Without one, the icon and name show. */
  preview?: string;
  /** Set false when trying again can't help, such as a file that is too large: this file then isn't a retry button. */
  retry?: boolean;
}

/** What the polite live region says. Each one returns the sentence to announce. */
export interface FileUploadAnnouncements {
  /** Files were picked or dropped. Defaults to "Added a.png, b.png". */
  added?: (names: string[]) => string;
  /** A file's status turned success. Defaults to "a.png uploaded". */
  success?: (name: string) => string;
  /** A file's status turned danger. Defaults to "a.png failed to upload". */
  danger?: (name: string) => string;
}

interface FileUploadBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onDrop'> {
  /** Under the title. */
  description?: ReactNode;
  /** The small line in the drop zone, such as "SVG, PNG, JPG, or GIF". */
  fileTypes?: ReactNode;
  /** `centered` puts the drop zone's icon above its text; `inline` beside it, in a shorter zone. */
  layout?: FileUploadLayout;
  /** The drop zone's instruction. Defaults to "Drag and drop files here or click to upload". */
  instruction?: ReactNode;
  /** Native `accept`: filters the file picker, and dropped files that don't match go to `onFilesReject`. */
  accept?: string;
  /** Native `multiple`: more than one file per pick or drop. Without it, a drop keeps the first file. */
  multiple?: boolean;
  /**
   * Native `name`. With it, the input keeps the last picked or dropped files for a form submit; without it, the
   * input is cleared after each pick, so the same file can be picked again.
   */
  name?: string;
  /** The drop zone takes no files, and the file list is hidden. */
  disabled?: boolean;
  /** Called with the files people pick or drop. Adding them to `files` and uploading them is the app's job. */
  onFilesAdd?: (files: File[]) => void;
  /** Called with dropped files that don't match `accept`. */
  onFilesReject?: (files: File[]) => void;
  /** The files under the drop zone. The list shows while it has any. */
  files?: FileUploadFile[];
  /** `list` shows each file as a row; `thumbnails` as a small tile, for pictures. */
  view?: FileUploadView;
  /** Called when a file's close button is pressed: cancel the upload (uploading) or remove the file. Without it, there is no close button. */
  onRemove?: (id: string) => void;
  /** Makes a failed file a button that tries again: the row ends with `retryText`, and pressing it calls this. */
  onRetry?: (id: string) => void;
  /** What a failed file says when it has no `description`. Defaults to "File didn’t upload." */
  failedText?: ReactNode;
  /** Added after a failed file's message when it can be tried again. Defaults to "Tap to try again." */
  retryText?: ReactNode;
  /** Accessible name of a file's close button. Defaults to "Remove <name>", or "Cancel upload of <name>" while uploading. */
  removeLabel?: (file: FileUploadFile) => string;
  /** Accessible name of the file list. Defaults to "Files". */
  filesLabel?: string;
  /** Override what the live region announces. */
  announcements?: FileUploadAnnouncements;
  /** Every other prop of the native file input. */
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'accept' | 'multiple' | 'name' | 'disabled'>;
}

/** The drop zone needs a name: a visible `title`, or `aria-label` / `aria-labelledby`. */
export type FileUploadProps = FileUploadBaseProps &
  (
    | {
        /** Above the drop zone, and the file input's accessible name. */
        title: ReactNode;
      }
    | { title?: undefined; 'aria-label': string }
    | { title?: undefined; 'aria-labelledby': string }
  );

/** True when a file matches a native `accept` list (".pdf", "image/*", "image/png"). */
function matchesAccept(file: File, accept: string | undefined) {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .some((token) =>
      token.startsWith('.') ? name.endsWith(token) : token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token,
    );
}

const defaultAnnouncements: Required<FileUploadAnnouncements> = {
  added: (names) => `Added ${names.join(', ')}`,
  success: (name) => `${name} uploaded`,
  danger: (name) => `${name} failed to upload`,
};

const defaultRemoveLabel = (file: FileUploadFile) =>
  file.status === 'uploading' ? `Cancel upload of ${file.name}` : `Remove ${file.name}`;

/** A drop zone people click or drop files on, with the list of added files. Figma: File Upload page, set "File-upload". */
export function FileUpload({
  title,
  description,
  fileTypes,
  layout = 'centered',
  instruction = 'Drag and drop files here or click to upload',
  accept,
  multiple,
  name,
  disabled,
  onFilesAdd,
  onFilesReject,
  files = [],
  view = 'list',
  onRemove,
  onRetry,
  failedText = 'File didn’t upload.',
  retryText = 'Tap to try again.',
  removeLabel = defaultRemoveLabel,
  filesLabel = 'Files',
  announcements,
  inputProps,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  ...rest
}: FileUploadProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const typesId = `${id}-types`;
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragOver, setDragOver] = useState(false);
  const [message, setMessage] = useState('');
  const { visuallyHiddenProps } = useVisuallyHidden();
  const say = { ...defaultAnnouncements, ...announcements };

  // Announce rows that turn success or danger, once per change.
  const statuses = useRef(new Map<string, FileUploadStatus>());
  useEffect(() => {
    const seen = statuses.current;
    const next = new Map<string, FileUploadStatus>();
    let sentence = '';
    for (const file of files) {
      const status = file.status ?? 'uploaded';
      next.set(file.id, status);
      const before = seen.get(file.id);
      if (before !== undefined && before !== status && (status === 'success' || status === 'danger')) {
        sentence = say[status](file.name);
      }
    }
    statuses.current = next;
    if (sentence) setMessage(sentence);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  const add = (list: File[]) => {
    if (list.length === 0) return;
    onFilesAdd?.(list);
    setMessage(say.added(list.map((f) => f.name)));
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    inputProps?.onChange?.(event);
    add(Array.from(event.currentTarget.files ?? []));
    if (name == null) event.currentTarget.value = '';
  };

  const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes('Files');

  const onDragEnter = (event: DragEvent<HTMLLabelElement>) => {
    if (disabled || !hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragOver(true);
  };

  const onDragOver = (event: DragEvent<HTMLLabelElement>) => {
    if (disabled || !hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const onDragLeave = () => {
    if (disabled) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragOver(false);
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    if (disabled) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragOver(false);
    const dropped = Array.from(event.dataTransfer.files);
    const accepted = dropped.filter((file) => matchesAccept(file, accept));
    const rejected = dropped.filter((file) => !matchesAccept(file, accept));
    const kept = multiple ? accepted : accepted.slice(0, 1);
    if (rejected.length) onFilesReject?.(rejected);
    // Hand the dropped files to the input too, so a form submit carries them.
    if (name != null && inputRef.current && kept.length) {
      try {
        const transfer = new DataTransfer();
        kept.forEach((file) => transfer.items.add(file));
        inputRef.current.files = transfer.files;
      } catch {
        // Older browsers can't build a FileList; onFilesAdd still has the files.
      }
    }
    add(kept);
  };

  const describedBy =
    [ariaDescribedby, description != null ? descriptionId : null, fileTypes != null ? typesId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div {...rest} className={`bland-file-upload${className ? ` ${className}` : ''}`} data-disabled={disabled || undefined}>
      {(title != null || description != null) && (
        <div className="bland-file-upload__header">
          {title != null && (
            <span id={titleId} className="bland-file-upload__title">
              {title}
            </span>
          )}
          {description != null && (
            <span id={descriptionId} className="bland-file-upload__description">
              {description}
            </span>
          )}
        </div>
      )}

      <label
        className="bland-file-upload__dropzone bland-focus-ring bland-smooth"
        data-drag-over={dragOver || undefined}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <input
          {...inputProps}
          {...visuallyHiddenProps}
          ref={inputRef}
          type="file"
          className="bland-file-upload__input"
          accept={accept}
          multiple={multiple}
          name={name}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-labelledby={title != null ? titleId : ariaLabelledby}
          aria-describedby={describedBy}
          onChange={onChange}
        />
        <span className="bland-file-upload__zone bland-smooth" data-layout={layout}>
          <span className="bland-file-upload__line">
            <span className="bland-file-upload__icon bland-smooth">
              <Icon>
                <UploadSimpleIcon />
              </Icon>
            </span>
            <span className="bland-file-upload__instruction">{instruction}</span>
          </span>
          {fileTypes != null && (
            <span id={typesId} className="bland-file-upload__types bland-smooth">
              {fileTypes}
            </span>
          )}
        </span>
      </label>

      {!disabled && files.length > 0 && (
        <ul className="bland-file-upload__files" data-view={view} aria-label={filesLabel}>
          {files.map((file) => (
            <FileItem
              key={file.id}
              file={file}
              view={view}
              onRemove={onRemove}
              onRetry={onRetry}
              failedText={failedText}
              retryText={retryText}
              removeLabel={removeLabel}
            />
          ))}
        </ul>
      )}

      <span {...visuallyHiddenProps} role="status">
        {message}
      </span>
    </div>
  );
}

/** One file: a card on a tray, with the close button on the tray (a row) or over the card's corner (a tile). */
function FileItem({
  file,
  view,
  onRemove,
  onRetry,
  failedText,
  retryText,
  removeLabel,
}: {
  file: FileUploadFile;
  view: FileUploadView;
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
  failedText: ReactNode;
  retryText: ReactNode;
  removeLabel: (file: FileUploadFile) => string;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const retried = useRef(false);
  const { visuallyHiddenProps } = useVisuallyHidden();
  const status = file.status ?? 'uploaded';
  const failed = status === 'danger';
  const retry = failed && onRetry != null && file.retry !== false;

  // Trying again turns the card back into plain text, so focus moves to the close button instead of getting lost.
  useLayoutEffect(() => {
    if (retry || !retried.current) return;
    retried.current = false;
    const close = closeRef.current;
    const active = close?.ownerDocument.activeElement;
    // Only when focus really was lost: people may have moved on by the time the status changes.
    if (close && (!active || active === close.ownerDocument.body)) close.focus({ preventScroll: true });
  }, [retry]);

  const message = failed ? (
    <>
      {file.description ?? failedText}
      {retry && <> {retryText}</>}
    </>
  ) : (
    file.description
  );

  const content =
    view === 'thumbnails' ? (
      <>
        <TileFace file={file} />
        {status === 'uploading' && (
          <span className="bland-file-upload__mark bland-smooth">
            <FileProgress file={file} />
          </span>
        )}
        {failed && (
          <>
            <span className="bland-file-upload__mark bland-smooth">
              <Icon>
                <WarningDiamondIcon />
              </Icon>
            </span>
            <span {...visuallyHiddenProps}> {message}</span>
          </>
        )}
      </>
    ) : (
      <>
        <span className="bland-file-upload__file-icon">
          <Icon>{file.icon ?? defaultFileIcon(file)}</Icon>
        </span>
        <span className="bland-file-upload__file-content">
          <span className="bland-file-upload__file-line">
            <span className="bland-file-upload__file-name">{file.name}</span>
            <span className="bland-file-upload__file-end">
              {status === 'uploading' && <FileProgress file={file} />}
              {(status === 'uploaded' || status === 'success') && file.size != null && <span>{file.size}</span>}
              {failed ? (
                <span className="bland-file-upload__file-status">
                  <Icon>
                    <WarningDiamondIcon />
                  </Icon>
                </span>
              ) : (
                // Always there, so it can fade out as well as in, together with the row's green.
                <span className="bland-file-upload__file-check">
                  <Icon>
                    <CheckCircleIcon />
                  </Icon>
                </span>
              )}
            </span>
          </span>
          {message != null && <span className="bland-file-upload__file-description"> {message}</span>}
        </span>
      </>
    );

  return (
    <li className="bland-file-upload__file bland-smooth" data-status={status}>
      {retry ? (
        <button
          type="button"
          className="bland-file-upload__card bland-smooth bland-focus-ring"
          onClick={(event) => {
            retried.current = event.currentTarget === event.currentTarget.ownerDocument.activeElement;
            onRetry(file.id);
          }}
        >
          {content}
        </button>
      ) : (
        <div className="bland-file-upload__card bland-smooth">{content}</div>
      )}
      {onRemove != null && (
        <button
          ref={closeRef}
          type="button"
          className="bland-file-upload__close bland-smooth bland-focus-ring"
          aria-label={removeLabel(file)}
          onClick={() => onRemove(file.id)}
        >
          <span className="bland-file-upload__close-icon bland-smooth">
            <Icon>
              <XIcon />
            </Icon>
          </span>
        </button>
      )}
    </li>
  );
}

const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif|heic|heif|bmp|tiff?|ico)$/;
const VIDEO = /\.(mp4|m4v|mov|webm|mkv|avi|wmv)$/;
const AUDIO = /\.(mp3|wav|m4a|aac|ogg|oga|flac|opus|aiff?)$/;
const ARCHIVE = /\.(zip|rar|7z|tar|gz|tgz|bz2|xz)$/;
const DOCUMENT = /\.(pdf|docx?|odt|rtf|txt|md|pages|xlsx?|csv|ods|numbers|pptx?|odp|key)$/;
const ARCHIVE_TYPE = /^application\/(zip|x-zip-compressed|vnd\.rar|x-rar-compressed|x-7z-compressed|x-tar|gzip|x-gzip|x-bzip2|x-xz)$/;
const DOCUMENT_TYPE = /^(text\/|application\/(pdf|msword|rtf|vnd\.openxmlformats-officedocument\.|vnd\.ms-|vnd\.oasis\.opendocument\.|vnd\.apple\.))/;

type FileKind = 'image' | 'video' | 'audio' | 'archive' | 'document';

function kindFromType(type: string): FileKind | undefined {
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  if (ARCHIVE_TYPE.test(type)) return 'archive';
  if (DOCUMENT_TYPE.test(type)) return 'document';
}

function kindFromName(name: string): FileKind | undefined {
  const lower = name.toLowerCase();
  if (IMAGE.test(lower)) return 'image';
  if (VIDEO.test(lower)) return 'video';
  if (AUDIO.test(lower)) return 'audio';
  if (ARCHIVE.test(lower)) return 'archive';
  if (DOCUMENT.test(lower)) return 'document';
}

const KIND_ICONS = {
  image: ImageIcon,
  video: VideoIcon,
  audio: MusicNoteIcon,
  archive: ArchiveIcon,
  document: FileArrowUpIcon,
} as const;

/** The default icon for a file: from its MIME type, else (an unknown or missing type) from its name's extension. */
function defaultFileIcon({ name, type = '' }: FileUploadFile) {
  const kind = kindFromType(type) ?? kindFromName(name);
  const KindIcon = kind ? KIND_ICONS[kind] : PaperclipIcon;
  return <KindIcon />;
}

/** A tile's picture, or its icon and name when there is none or it fails to load. */
function TileFace({ file }: { file: FileUploadFile }) {
  const [broken, setBroken] = useState<string>();
  if (file.preview != null && file.preview !== broken) {
    return (
      <img
        className="bland-file-upload__preview bland-smooth"
        src={file.preview}
        alt={file.name}
        onError={() => setBroken(file.preview)}
      />
    );
  }
  return (
    <>
      <span className="bland-file-upload__file-icon">
        <Icon>{file.icon ?? defaultFileIcon(file)}</Icon>
      </span>
      <span className="bland-file-upload__file-name">{file.name}</span>
    </>
  );
}

/** A ring that fills, with the percentage; a spinner while the progress is unknown. */
function FileProgress({ file }: { file: FileUploadFile }) {
  const value = file.progress == null ? undefined : Math.min(100, Math.max(0, file.progress));
  return (
    <>
      <span
        role="progressbar"
        className="bland-file-upload__progress"
        aria-label={file.name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value == null ? undefined : Math.round(value)}
      >
        {value == null ? (
          <Spinner type="spokes" color="subtle" decorative />
        ) : (
          <svg className="bland-file-upload__ring" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle className="bland-file-upload__ring-track" cx="8" cy="8" r="7" />
            <circle
              className="bland-file-upload__ring-arc"
              cx="8"
              cy="8"
              r="7"
              pathLength={1}
              style={{ '--_left': 1 - value / 100 } as CSSProperties}
            />
          </svg>
        )}
      </span>
      {value != null && (
        <span className="bland-file-upload__percent" aria-hidden="true">
          {Math.round(value)}%
        </span>
      )}
    </>
  );
}
