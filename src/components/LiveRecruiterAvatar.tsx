import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import type { LiveAvatarSession } from '../lib/liveAvatarSdk';
import { AvatarPanelHeader } from './tutor/TutorAvatar';
import { useVisualViewport } from '../lib/useVisualViewport';

const MAX_QUESTIONS = 8;
const START_TIMEOUT_MS = 25_000;
const MAX_INPUT = 240;
const prompts = [
  ['Role fit', 'How does this portfolio relate to Enterprise Technical Support II and network operations?'],
  ['Architecture', 'What architecture and reliability tradeoffs connect these projects?'],
  ['AMC & Shared Agent Brain', 'How do Agent Mission Control and the Shared Agent Brain coordinate work and handoffs?'],
  ['Homelab & SIEM', 'How does the homelab connect network health, availability, and security telemetry?'],
  ['Certs & study platform', 'How does the Certification Study Platform support certification prep and use AI?'],
  ['Availability', 'How should a recruiter verify current availability or discuss next steps? Do not guess.'],
];
const studyPrompts = [
  ['Choose a track', 'Which certification preparation tracks does the RvaleLabs platform offer?'],
  ['Study routine', 'How can I combine practice exams, flashcards, and cheat sheets in a study routine?'],
  ['Review weak spots', 'How can I use exam review and weak-spot practice to plan my next study session?'],
  ['How the tutor works', 'What is the difference between the public avatar preview and the Study Tutor chat?'],
];

type Attempt = {
  controller: AbortController;
  session?: LiveAvatarSession;
  start?: Promise<void>;
  unsubscribe?: () => void;
  timer?: number;
};

export default function LiveRecruiterAvatar({ endpoint = process.env.REACT_APP_LIVEAVATAR_TOKEN_URL?.trim(), variant = 'portfolio', sandboxPreview = process.env.REACT_APP_LIVEAVATAR_SANDBOX_PREVIEW === 'true', autoStart = false, onSessionEnd }: { endpoint?: string; variant?: 'portfolio' | 'study'; sandboxPreview?: boolean; autoStart?: boolean; onSessionEnd?: (notice: string) => void }) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'ready'>('idle');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState('');
  const [asked, setAsked] = useState(0);
  const remaining = useRef(MAX_QUESTIONS);
  const active = useRef<Attempt | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const inDrawer = variant === 'study';
  const viewport = useVisualViewport(!inDrawer && status === 'ready');
  const footerSlot = useRef<HTMLDivElement>(null);
  const [keyboardDock, setKeyboardDock] = useState<{ left: number; width: number; top: number; slotHeight: number }>();
  useEffect(() => {
    const slot = footerSlot.current;
    if (!slot || !viewport?.bottomInset || !slot.contains(document.activeElement)) {
      setKeyboardDock(undefined);
      return;
    }
    // A sticky element is constrained by the Portfolio panel's scroll container.
    // Dock the focused footer to the visual viewport while the keyboard is open.
    const { left, width, height } = slot.getBoundingClientRect();
    setKeyboardDock({ left, width, top: viewport.top + viewport.height, slotHeight: height });
  }, [viewport]);
  const fallback = inDrawer ? 'text chat' : 'Guided';
  const suggestions = inDrawer ? studyPrompts : prompts;

  const release = useCallback(() => {
    const attempt = active.current;
    if (!attempt) return;
    active.current = null;
    attempt.controller.abort();
    window.clearTimeout(attempt.timer);
    attempt.unsubscribe?.();
    if (video.current) video.current.srcObject = null;
    // The SDK cannot always stop while its initial room connection is pending.
    // Wait for start to settle, then shut down any session that finished late.
    const session = attempt.session;
    if (session) void Promise.resolve(attempt.start).catch(() => {}).then(() => session.stop()).catch(() => {});
  }, []);

  useEffect(() => {
    window.addEventListener('pagehide', release);
    return () => {
      window.removeEventListener('pagehide', release);
      release();
    };
  }, [release]);

  const finish = useCallback((message: string, ended = false) => {
    release();
    setStatus('idle');
    setNotice(message);
    if (ended) onSessionEnd?.(message);
  }, [onSessionEnd, release]);

  const start = useCallback(async () => {
    if (!endpoint || active.current) return;
    const attempt: Attempt = { controller: new AbortController() };
    active.current = attempt;
    remaining.current = MAX_QUESTIONS;
    setStatus('connecting');
    setAsked(0);
    setDraft('');
    setNotice('');
    attempt.timer = window.setTimeout(() => finish(`The avatar took too long to connect. Try again or switch to ${fallback}.`), START_TIMEOUT_MS);
    try {
      const response = await fetch(endpoint, { method: 'POST', cache: 'no-store', credentials: 'omit', redirect: 'error', signal: attempt.controller.signal });
      if (active.current !== attempt) return;
      if (response.status === 429) {
        finish(`The live session limit was reached. Try again later or switch to ${fallback}.`);
        return;
      }
      if (!response.ok) throw new Error('Token endpoint failed');
      const { sessionToken, maxDurationSeconds } = await response.json();
      if (typeof sessionToken !== 'string' || !sessionToken || !Number.isInteger(maxDurationSeconds) || maxDurationSeconds < 1 || maxDurationSeconds > 120) {
        throw new Error('Invalid session response');
      }
      const { LiveAvatarSession, SessionEvent } = await import('../lib/liveAvatarSdk');
      if (active.current !== attempt) return;
      const session = new LiveAvatarSession(sessionToken, { voiceChat: { autoStart: false }, video: { defaultCameraEnabled: false }, autoKeepAlive: false });
      attempt.session = session;
      let mediaReady = false;
      let connected = false;
      const ready = () => {
        if (connected && mediaReady && active.current === attempt) {
          window.clearTimeout(attempt.timer);
          attempt.timer = window.setTimeout(() => finish('The live session reached its time limit.', true), maxDurationSeconds * 1000);
          setStatus('ready');
        }
      };
      const attach = () => {
        if (active.current !== attempt || !video.current) return;
        session.attach(video.current);
        mediaReady = true;
        ready();
      };
      const disconnected = () => {
        if (active.current === attempt) finish(connected ? 'The live session ended.' : `The avatar could not connect. Try again or switch to ${fallback}.`, connected);
      };
      session.on(SessionEvent.SESSION_STREAM_READY, attach);
      session.on(SessionEvent.SESSION_DISCONNECTED, disconnected);
      attempt.unsubscribe = () => {
        session.off(SessionEvent.SESSION_STREAM_READY, attach);
        session.off(SessionEvent.SESSION_DISCONNECTED, disconnected);
      };
      attempt.start = session.start();
      await attempt.start;
      connected = true;
      ready();
    } catch {
      if (active.current === attempt) finish(`Live avatar is temporarily unavailable. Try again or switch to ${fallback}.`);
    }
  }, [endpoint, fallback, finish]);

  useEffect(() => {
    if (!autoStart) return;
    // Let cleanup cancel before minting a token, including Strict Mode replay.
    const activation = window.setTimeout(() => { void start(); }, 0);
    return () => window.clearTimeout(activation);
  }, [autoStart, start]);

  const ask = (text: string) => {
    const message = text.trim();
    const session = active.current?.session;
    if (!message || message.length > MAX_INPUT || status !== 'ready' || !session || remaining.current <= 0) return;
    try {
      session.message(message);
      remaining.current -= 1;
      setAsked(MAX_QUESTIONS - remaining.current);
      setDraft('');
      setNotice('');
    } catch {
      setNotice('The question could not be sent.');
    }
  };

  const ready = status === 'ready';
  const statusText = !endpoint ? 'Unavailable' : status === 'connecting' ? 'Connecting…' : ready ? `${asked} of ${MAX_QUESTIONS} questions used` : 'Up to 8 questions per session';
  return (
    <Stack sx={inDrawer ? { flex: 1, minHeight: 0 } : undefined}>
      {autoStart ? (
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center" sx={{ px: 2, py: 1, flexShrink: 0 }}>
          {sandboxPreview && <Typography variant="caption" color="text.secondary">Sandbox preview</Typography>}
          <Typography role="status" variant="body2">{statusText}</Typography>
        </Stack>
      ) : <Box sx={{ px: inDrawer ? 2 : 0, py: 1, flexShrink: 0 }}>
        <AvatarPanelHeader title={sandboxPreview ? 'Sandbox preview' : 'Live avatar'} status={statusText} showPortrait={!ready}
          action={status !== 'idle' && <Button size="small" onClick={() => finish('The live session ended.')} sx={{ flexShrink: 0, minHeight: 44 }}>End session</Button>} />
      </Box>}
      <Stack spacing={1.5} sx={inDrawer ? { flex: 1, minHeight: 0, overflowY: 'auto', px: 2, pb: 1 } : { pb: 1 }}>
        {status !== 'ready' && <Typography variant="body2" color="text.secondary">No sign-in needed. Questions are sent to LiveAvatar; don’t include personal information. Camera and microphone stay off.</Typography>}
        {!endpoint && <Alert severity="info">Live avatar is not available yet. Use {fallback} in the meantime.</Alert>}
        {endpoint && status === 'idle' && (!autoStart || notice) && <Button variant="contained" onClick={start} sx={{ alignSelf: 'flex-start', minHeight: 44 }}>{autoStart ? 'Retry live session' : 'Start live avatar'}</Button>}
        {((autoStart && endpoint) || status !== 'idle') && <Box component="video" ref={video} aria-label={inDrawer ? 'Live study avatar' : 'Live portfolio avatar'} autoPlay playsInline controls={ready}
          sx={{ display: ready ? 'block' : 'none', width: '100%', maxHeight: '52vh', aspectRatio: '16 / 9', bgcolor: 'common.black', borderRadius: 2 }} />}
        {notice && <Alert severity="info">{notice}</Alert>}
      </Stack>
      {ready && <Box ref={footerSlot} sx={{ flexShrink: 0, minHeight: keyboardDock?.slotHeight }}>
      <Box data-testid="live-composer-footer" sx={{
        ...(keyboardDock && { position: 'fixed', left: keyboardDock.left, width: keyboardDock.width, top: keyboardDock.top, transform: 'translateY(-100%)', zIndex: 2, px: 1, boxSizing: 'border-box' }),
        ...(inDrawer && { px: 2 }),
        pt: 1, pb: 'max(8px, env(safe-area-inset-bottom))', bgcolor: 'background.paper', borderTop: 1, borderColor: 'divider',
      }}>
        {asked < MAX_QUESTIONS ? (
          <Stack component="form" onSubmit={(event) => { event.preventDefault(); ask(draft); }} spacing={0.75}>
            <TextField fullWidth size="small" select SelectProps={{ native: true }} inputProps={{ 'aria-label': 'Suggested questions' }} value="" onChange={(event) => ask(event.target.value)}>
              <option value="">Suggested questions</option>
              {suggestions.map(([label, text]) => <option key={label} value={text}>{label}</option>)}
            </TextField>
            <Stack direction="row" spacing={1}>
              <TextField fullWidth size="small" label={inDrawer ? 'Study-platform question' : 'Portfolio question'} value={draft} onChange={(event) => setDraft(event.target.value)} inputProps={{ maxLength: MAX_INPUT }} />
              <Button type="submit" variant="contained" sx={{ minHeight: 44 }} disabled={!draft.trim()}>Ask</Button>
            </Stack>
          </Stack>
        ) : <Typography role="status" variant="body2">Question limit reached. You can still listen to the last answer.</Typography>}
      </Box></Box>}
    </Stack>
  );
}
