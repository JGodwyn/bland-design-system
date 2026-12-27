import { useEffect, useState, type ReactNode } from 'react';
import type { Story } from '../../../playground/story';
import { ChatMessageBar, type ChatMessageBarProps } from './ChatMessageBar';

/** Figma's message-bar/width frame: a fixed width (the width a wrapping message takes), shrinking only on narrow screens. */
function Frame({ children }: { children: ReactNode }) {
  return <div style={{ width: 'var(--message-bar-width)', maxWidth: '100%' }}>{children}</div>;
}

/** m:ss for a count of seconds. */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * The playground's bar works like the real thing: record switches to the recording state with a running timer, delete
 * or send ends it, and the reply's close button closes the reply. The replying and recording controls set where it starts.
 */
function DemoBar({ replying, recording: startRecording, ...args }: ChatMessageBarProps & { replying: boolean }) {
  const [replyOpen, setReplyOpen] = useState(replying);
  const [recording, setRecording] = useState(!!startRecording);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!recording) return;
    setSeconds(0);
    const id = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);
  return (
    <ChatMessageBar
      {...args}
      {...tools}
      reply={replyOpen ? reply : undefined}
      onReplyClose={() => setReplyOpen(false)}
      onRecordStart={() => setRecording(true)}
      recording={recording}
      recordingTime={clock(seconds)}
      onRecordCancel={() => setRecording(false)}
      onRecordSend={() => setRecording(false)}
    />
  );
}

const reply = { name: 'Jane Doe', message: 'Replying to this message' };
const tools = { onEmoji: () => {}, onSticker: () => {}, onAttach: () => {}, onRecordStart: () => {} };

/** A working composer: sends into a list, records, replies. tests/chat-message-bar.spec.ts drives it. */
function Composer() {
  const [sent, setSent] = useState<string[]>([]);
  const [replying, setReplying] = useState(true);
  const [recording, setRecording] = useState(false);
  return (
    <div className="pg-stack">
      <Frame>
        <ChatMessageBar
          data-testid="composer"
          {...tools}
          reply={replying ? reply : undefined}
          onReplyClose={() => setReplying(false)}
          onSend={(text) => setSent((s) => [...s, text])}
          onRecordStart={() => setRecording(true)}
          recording={recording}
          recordingTime="0:03"
          onRecordCancel={() => setRecording(false)}
          onRecordSend={() => {
            setRecording(false);
            setSent((s) => [...s, '(voice message)']);
          }}
        />
      </Frame>
      <ol data-testid="sent" aria-label="Sent">
        {sent.map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ol>
    </div>
  );
}

export default {
  title: 'Chat message bar',
  description:
    'The composer at the bottom of a chat: a text field that grows with its text, and a send button that turns into a record button while the field is empty.',
  usage: [
    '`onSend` gets the text when people press send or Enter. Shift+Enter starts a new line.',
    'Pass `onRecordStart` to offer voice notes. While `recording` is on, the bar shows a timer with cancel and send.',
    'Show the message being answered with `reply`, and let people drop it with `onReplyClose`.',
    'Each field button (`onEmoji`, `onSticker`, `onAttach`) shows only when you pass its handler.',
  ],
  whenToUse: [
    'People write messages in a chat.',
    'They may also reply to a message, add files or record a voice note.',
  ],
  whenNotToUse: [
    'For a comment or a description in a form, use TextArea.',
    'For a single line of text, use TextInput.',
  ],
  variants: {
    props: { border: [true, false], disabled: [false, true] },
    render: ({ border, disabled }) => (
      <>
        <Frame>
          <ChatMessageBar {...tools} border={border} disabled={disabled} reply={reply} onReplyClose={() => {}} />
        </Frame>
        <Frame>
          <ChatMessageBar {...tools} border={border} disabled={disabled} recording recordingTime="0:12" onRecordCancel={() => {}} onRecordSend={() => {}} />
        </Frame>
      </>
    ),
  },
  components: ['ChatMessageBar'],
  demo: {
    component: 'ChatMessageBar',
    args: { defaultValue: '', replying: true, recording: false, border: true, disabled: false },
    controls: {
      border: { kind: 'boolean' },
      defaultValue: false,
      value: false,
      recordingTime: false,
      placeholder: { kind: 'text' },
      replying: { kind: 'boolean' },
    },
    needs: {
      placeholder: { prop: 'recording', value: false, keep: true },
    },
    render: ({ replying, recording, ...args }) => (
      <Frame>
        {/* A new key when a control changes, so the bar starts again from the controls. */}
        <DemoBar key={`${replying}-${recording}`} {...(args as ChatMessageBarProps)} replying={replying} recording={recording} />
      </Frame>
    ),
    code: ({ replying, recording, ...args }) => ({
      ...args,
      onSend: '{send}',
      onEmoji: '{openEmoji}',
      onSticker: '{openStickers}',
      onAttach: '{attach}',
      onRecordStart: '{startRecording}',
      reply: replying ? "{{ name: 'Jane Doe', message: 'Replying to this message' }}" : undefined,
      onReplyClose: replying ? '{cancelReply}' : undefined,
      recording: recording || undefined,
      recordingTime: recording ? '{recordingTime}' : undefined,
      onRecordCancel: recording ? '{deleteRecording}' : undefined,
      onRecordSend: recording ? '{sendRecording}' : undefined,
    }),
  },
  render: () => (
    <>
      {[false, true].map((replying) => (
        <div key={String(replying)} className="pg-stack">
          <span className="pg-label">{replying ? <><code>reply</code>: </> : ''}empty (record), with text (send), <code>recording</code></span>
          <Frame>
            <div className="pg-stack">
              <ChatMessageBar {...tools} reply={replying ? reply : undefined} onReplyClose={() => {}} />
              <ChatMessageBar {...tools} defaultValue="Hello" reply={replying ? reply : undefined} onReplyClose={() => {}} />
              <ChatMessageBar
                {...tools}
                recording
                recordingTime="1:00"
                onRecordCancel={() => {}}
                onRecordSend={() => {}}
                reply={replying ? reply : undefined}
                onReplyClose={() => {}}
              />
            </div>
          </Frame>
        </div>
      ))}

      <div className="pg-stack">
        <span className="pg-label">Long text grows the field; a long reply ends in an ellipsis; without <code>onRecordStart</code> the send button stays, off while empty</span>
        <Frame>
          <div className="pg-stack">
            <ChatMessageBar
              {...tools}
              defaultValue={'A longer message that wraps onto a second line\nand a third after a line break'}
              reply={{ name: 'A name far too long for the panel it sits in', message: 'A quoted message far too long for the panel it sits in' }}
              onReplyClose={() => {}}
            />
            <ChatMessageBar onAttach={() => {}} />
          </div>
        </Frame>
      </div>

      <div className="pg-stack">
        <span className="pg-label"><code>disabled</code></span>
        <Frame>
          <ChatMessageBar {...tools} disabled />
        </Frame>
      </div>

      <div className="pg-stack">
        <span className="pg-label">Try it: type and press Enter, record, cancel the reply</span>
        <Composer />
      </div>

      <div className="pg-stack">
        <span className="pg-label">Keyboard focus: the buttons and the field (turned on here to show it)</span>
        <div className="pg-focus">
          <Frame>
            <ChatMessageBar {...tools} reply={reply} onReplyClose={() => {}} />
          </Frame>
        </div>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>border={'{false}'}</code>: on its own panel, the fill alone marks the field</span>
        <div style={{ display: 'grid', gap: 16, width: '100%', maxWidth: 288 }}>
            <ChatMessageBar {...tools} border={false} />
            <ChatMessageBar {...tools} border={false} defaultValue="Hello" reply={reply} onReplyClose={() => {}} />
        </div>
      </div>
    </>
  ),
} satisfies Story;
