import React, { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import type { LiveAvatarSession } from '../lib/liveAvatarSdk';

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

export default function LiveRecruiterAvatar({ endpoint = process.env.REACT_APP_LIVEAVATAR_TOKEN_URL?.trim(), variant = 'portfolio' }: { endpoint?: string; variant?: 'portfolio' | 'study' }) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'ready'>('idle');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState('');
  const [asked, setAsked] = useState(0);
  const remaining = useRef(MAX_QUESTIONS);
  const active = useRef<Attempt | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  const release = () => {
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
  };

  useEffect(() => {
    window.addEventListener('pagehide', release);
    return () => {
      window.removeEventListener('pagehide', release);
      release();
    };
  }, []);

  const finish = (message: string) => {
    release();
    setStatus('idle');
    setNotice(message);
  };

  const start = async () => {
    if (!endpoint || active.current) return;
    const attempt: Attempt = { controller: new AbortController() };
    active.current = attempt;
    remaining.current = MAX_QUESTIONS;
    setStatus('connecting');
    setAsked(0);
    setDraft('');
    setNotice('');
    attempt.timer = window.setTimeout(() => finish('The avatar took too long to connect. Try again or switch to Guided.'), START_TIMEOUT_MS);
    try {
      const response = await fetch(endpoint, { method: 'POST', cache: 'no-store', credentials: 'omit', redirect: 'error', signal: attempt.controller.signal });
      if (active.current !== attempt) return;
      if (response.status === 429) {
        finish('The live session limit was reached. Try again later or switch to Guided.');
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
          attempt.timer = window.setTimeout(() => finish('The live session reached its time limit.'), maxDurationSeconds * 1000);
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
        if (active.current === attempt) finish(connected ? 'The live session ended.' : 'The avatar could not connect. Try again or switch to Guided.');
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
      if (active.current === attempt) finish('Live avatar is temporarily unavailable. Try again or switch to Guided.');
    }
  };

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

  if (!endpoint) return <Alert severity="info">{variant === 'study' ? 'Interactive avatar is not available yet. Study Tutor chat is still available.' : 'Live avatar is not available yet. Use Guided or Video Walkthrough in the meantime.'}</Alert>;

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">No sign-in needed. Ask up to eight questions in a short session. Questions are sent to LiveAvatar; don’t include personal information. The camera and microphone stay off.</Typography>
      {status === 'idle' ? (
        <Button variant="contained" onClick={start} sx={{ alignSelf: 'flex-start' }}>Start live avatar</Button>
      ) : (
        <>
          <Box component="video" ref={video} aria-label={variant === 'study' ? 'Live study avatar' : 'Live portfolio avatar'} autoPlay playsInline controls
            sx={{ width: '100%', maxHeight: '52vh', aspectRatio: '16 / 9', bgcolor: 'common.black', borderRadius: 2 }} />
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Typography role="status" variant="body2">{status === 'connecting' ? 'Connecting…' : `${asked} of ${MAX_QUESTIONS} questions used`}</Typography>
            <Button variant="outlined" onClick={() => finish('The live session ended.')}>End session</Button>
          </Stack>
        </>
      )}
      {notice && <Alert severity="info">{notice}</Alert>}
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" aria-label={variant === 'study' ? 'Study prompts' : 'Recruiter prompts'}>
        {(variant === 'study' ? studyPrompts : prompts).map(([label, text]) => (
          <Button key={label} variant="outlined" disabled={status !== 'ready' || asked >= MAX_QUESTIONS} onClick={() => ask(text)}>{label}</Button>
        ))}
      </Stack>
      {status === 'ready' && (
        asked < MAX_QUESTIONS ? (
          <Stack component="form" onSubmit={(event) => { event.preventDefault(); ask(draft); }} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField fullWidth size="small" label={variant === 'study' ? 'Or type a study-platform question' : 'Or type a portfolio question'} value={draft} onChange={(event) => setDraft(event.target.value)} inputProps={{ maxLength: MAX_INPUT }} />
            <Button type="submit" variant="contained" disabled={!draft.trim()}>Ask</Button>
          </Stack>
        ) : <Typography role="status" variant="body2">Question limit reached. You can still listen to the last answer.</Typography>
      )}
    </Stack>
  );
}
