import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Fab, Modal, Paper, Stack, TextField, Typography } from '@mui/material';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { boundedHistory, ChatMessage, TutorApiError, TutorUsage } from '../../lib/tutorApi';
import { createTutorClient } from '../../lib/tutorClient';
import { useSpeechSynthesis } from '../../lib/useSpeechSynthesis';
import { AvatarPanelHeader } from './TutorAvatar';
import LiveRecruiterAvatar from '../LiveRecruiterAvatar';
import { useVisualViewport } from '../../lib/useVisualViewport';

interface FailedQuestion { prompt: string; history: ChatMessage[]; appendUser?: boolean }
export default function StudyTutor({ openSignal = 0 }: { openSignal?: number }) {
  const [open, setOpen] = useState(false);
  const viewport = useVisualViewport(open);
  const [interactive, setInteractive] = useState(false);
  useEffect(() => { if (openSignal > 0) { setOpen(true); setInteractive(false); } }, [openSignal]);
  useEffect(() => {
    const receivePortfolioPrompt = (event: Event) => {
      const prompt = (event as CustomEvent<{ prompt?: unknown }>).detail?.prompt;
      if (typeof prompt !== 'string' || !prompt.trim()) return;
      setOpen(true);
      setInteractive(false);
      setPrompt(prompt.slice(0, 4000));
      setQueuedPrompt(prompt.slice(0, 4000));
    };
    window.addEventListener('rvalelabs:study-tutor-prompt', receivePortfolioPrompt);
    return () => window.removeEventListener('rvalelabs:study-tutor-prompt', receivePortfolioPrompt);
  }, []);
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(Boolean(supabase));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [usage, setUsage] = useState<TutorUsage | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);
  const [failed, setFailed] = useState<FailedQuestion | null>(null);

  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const generation = useRef(0);
  // A GET started before a completed prompt must not roll its quota backward.
  const quotaVersion = useRef(0);
  const account = useRef<string | null>(null);
  const requests = useRef(new Set<AbortController>());
  const sendingLock = useRef(false);
  const submitRef = useRef<((retry?: FailedQuestion) => Promise<void>) | null>(null);
  const { supported: speechSupported, speaking, speak, stop } = useSpeechSynthesis();
  const stopSpeaking = useCallback(() => { stop(); setSpeakingIndex(null); }, [stop]);
  const client = useMemo(() => createTutorClient(session?.access_token ?? null), [session?.access_token]);
  const invalidate = useCallback(() => {
    generation.current++;
    requests.current.forEach(controller => controller.abort());
    requests.current.clear(); sendingLock.current = false;
  }, []);
  const applySession = useCallback((next: Session | null) => {
    invalidate();
    if (account.current !== (next?.user.id ?? null) || !next) {
      stopSpeaking();
      setMessages([]); setPrompt(''); setFailed(null); setPassword(''); setNewPassword(''); setShowPasswordForm(false); setShowAuthForm(false);
    }
    account.current = next?.user.id ?? null;
    setSession(next ? { ...next } : null); setUsage(null); setError(''); setNotice('');
    setInitializing(false); setAuthBusy(false); setSending(false); setChecking(false);
  }, [invalidate, stopSpeaking]);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    let receivedEvent = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (alive) { receivedEvent = true; applySession(next); }
    });
    supabase.auth.getSession().then(({ data, error: authError }) => {
      if (!alive || receivedEvent) return;
      applySession(data.session);
      if (authError) setError(authError.message);
    }).catch(() => { if (alive && !receivedEvent) { setInitializing(false); setError('Unable to restore your session. Please sign in.'); } });
    return () => { alive = false; invalidate(); subscription.unsubscribe(); };
  }, [applySession, invalidate]);

  const refreshUsage = useCallback(async () => {
    const current = generation.current;
    const version = quotaVersion.current;
    const controller = new AbortController(); requests.current.add(controller);
    setChecking(true);
    try {
      const value = await client.getUsage(controller.signal);
      if (current === generation.current && version === quotaVersion.current) { setUsage(value); return value; }
    } catch (err) {
      if (current === generation.current && version === quotaVersion.current) {
        setUsage(null);
        setError(err instanceof TutorApiError && err.status === 401 ? 'Your session is no longer authorized. Sign out and sign in again.' : err instanceof Error ? err.message : 'Unable to check usage.');
      }
    } finally {
      requests.current.delete(controller);
      if (current === generation.current) setChecking(false);
    }
  }, [client]);
  useEffect(() => { if (open && !initializing) void refreshUsage(); }, [open, initializing, session, refreshUsage]);
  useEffect(() => {
    if (!open || !usage) return;
    const remaining = Date.parse(usage.resetsAt) - Date.now();
    if (!Number.isFinite(remaining)) return;
    // A stale server timestamp is retried slowly, never in a tight loop.
    const timer = setTimeout(() => { void refreshUsage(); }, Math.min(2147483647, Math.max(1000, remaining + 50)));
    const onVisible = () => { if (document.visibilityState === 'visible' && Date.now() >= Date.parse(usage.resetsAt)) void refreshUsage(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [open, usage, refreshUsage]);

  const authenticate = async (signup: boolean) => {
    if (!supabase) return;
    setAuthBusy(true); setError(''); setNotice('');
    const current = generation.current;
    try {
      const result = signup ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
      if (current !== generation.current) return;
      if (result.error) throw result.error;
      setPassword('');
      if (result.data.session) applySession(result.data.session);
      else if (signup) setNotice('Check your email to confirm your account, then sign in.');
    } catch (err) { if (current === generation.current) setError(err instanceof Error ? err.message : 'Authentication failed.'); }
    finally { if (current === generation.current) setAuthBusy(false); }
  };
  const savePassword = async () => {
    if (!supabase || !session || newPassword.length < 12 || authBusy) return;
    const userId = session.user.id;
    setAuthBusy(true); setError(''); setNotice('');
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (account.current !== userId) return;
      if (updateError) throw updateError;
      setNewPassword(''); setShowPasswordForm(false);
      setNotice('Password saved. You can sign in with email and password next time.');
    } catch (err) {
      if (account.current === userId) setError(err instanceof Error ? err.message : 'Unable to save password.');
    } finally { if (account.current === userId) setAuthBusy(false); }
  };
  const logout = async () => {
    if (!supabase) return;
    applySession(null);
    const current = generation.current;
    try {
      const result = await supabase.auth.signOut();
      if (result.error && current === generation.current) setError(`${result.error.message} Please try signing out again.`);
    } catch { if (current === generation.current) setError('Sign out failed. Please try again.'); }
  };
  const submit = async (retry?: FailedQuestion) => {
    if (!usage || (!usage.isAdmin && usage.remaining === 0) || sendingLock.current || checking) return;
    const question = retry?.prompt ?? prompt;
    if (!question.trim() || question.length > 4000) return;
    stopSpeaking();
    const history = retry?.history ?? boundedHistory(messages);
    const current = generation.current;
    const controller = new AbortController(); requests.current.add(controller);
    sendingLock.current = true; setSending(true); setError(''); setFailed(null); setPrompt('');
    if (!retry || retry.appendUser) setMessages(previous => [...previous, { role: 'user', content: question }]);
    try {
      const result = await client.sendPrompt(question, history, controller.signal);
      if (current !== generation.current) return;
      quotaVersion.current++;
      setMessages(previous => [...previous, { role: 'assistant', content: result.answer }]); setUsage(result.usage);
    } catch (err) {
      if (current !== generation.current) return;
      quotaVersion.current++;
      const apiError = err instanceof TutorApiError ? err : null;
      if (apiError?.usage) setUsage(apiError.usage);
      setError(apiError?.status === 401 ? 'Your session is no longer authorized. Sign out and sign in again.' : err instanceof Error ? err.message : 'Tutor request failed.');
      if (apiError?.status !== 429 && apiError?.status !== 401) setFailed({ prompt: question, history });
      // Failed upstream calls can still reserve quota. GET never consumes it.
      await refreshUsage();
    } finally {
      requests.current.delete(controller);
      if (current === generation.current) { sendingLock.current = false; setSending(false); }
    }
  };
  submitRef.current = submit;
  useEffect(() => {
    if (!queuedPrompt || !open || interactive || !usage || checking || sending) return;
    const nextPrompt = queuedPrompt;
    setQueuedPrompt(null);
    void submitRef.current?.({ prompt: nextPrompt, history: [], appendUser: true });
  }, [checking, interactive, open, queuedPrompt, sending, usage]);
  const exhausted = usage !== null && !usage.isAdmin && usage.remaining === 0;
  const guestExhausted = !session && exhausted;
  const quotaStatus = usage?.isAdmin ? 'Admin · Unlimited prompts' : usage ? (guestExhausted ? 'Guest chat limit reached' : `${usage.remaining} of ${usage.limit} ${session ? 'prompts remaining' : 'guest questions remaining today'}`) : checking ? 'Checking chat quota…' : 'Chat quota unavailable';
  const quotaReset = usage && !usage.isAdmin ? `Resets ${new Date(usage.resetsAt).toLocaleString()}` : undefined;
  const avatarState = sending ? 'thinking' : speaking ? 'speaking' : 'idle';
  const openInteractive = () => { stopSpeaking(); setShowAuthForm(false); setInteractive(true); };
  const loginForm = <Box component="form" onSubmit={e => { e.preventDefault(); void authenticate(false); }}><Stack spacing={2}>
    <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
    <TextField label="Password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
    <Button type="submit" variant="contained" disabled={authBusy}>Sign in</Button>
    <Button disabled={authBusy || !email || !password} onClick={() => void authenticate(true)}>Create account</Button>
    {authBusy && <CircularProgress size={24} aria-label="Authenticating"/>}
  </Stack></Box>;
  const transcript = (
    <Stack role="log" aria-label="Tutor conversation" aria-live="polite" spacing={2} sx={{ overflowWrap: 'anywhere' }}>
      {messages.map((message, index) => <Box key={index} sx={{ p: 1.5, borderRadius: 1, bgcolor: message.role === 'user' ? 'action.hover' : 'background.default' }}>
        <Typography variant="subtitle2">{message.role === 'user' ? 'You' : 'Tutor'}</Typography>
        <Typography sx={{ whiteSpace: 'pre-wrap' }}>{message.content}</Typography>
        {message.role === 'assistant' && speechSupported && (speakingIndex === index
          ? <Button size="small" onClick={stopSpeaking}>Stop</Button>
          : <Button size="small" onClick={() => { speak(message.content, () => setSpeakingIndex(prev => prev === index ? null : prev)); setSpeakingIndex(index); }}>Speak</Button>)}
      </Box>)}
    </Stack>
  );
  const composer = <Box component="form" onSubmit={e => { e.preventDefault(); void submit(); }}><Stack spacing={1}>
      <Stack direction="row" spacing={1} alignItems="flex-start">
        <TextField fullWidth size="small" label="Your question" multiline minRows={1} maxRows={3} value={prompt} onChange={e => setPrompt(e.target.value)} inputProps={{ maxLength: 4000 }} disabled={sending} />
        <Button type="submit" variant="contained" sx={{ minHeight: 44, flexShrink: 0 }} disabled={sending || checking || !usage || exhausted || !prompt.trim() || prompt.length > 4000}>Send question</Button>
      </Stack>
      {sending && <CircularProgress size={24} aria-label="Tutor is thinking"/>}
      {failed && <><Typography variant="caption">A failed request may count toward your daily quota. Retrying sends a new request.</Typography><Button disabled={sending || checking || !usage || exhausted} onClick={() => void submit(failed)}>Retry question</Button></>}
    </Stack></Box>;
  const close = () => { setOpen(false); setInteractive(false); stopSpeaking(); };
  return <>
    <Fab color="primary" aria-label="Open study tutor" onClick={() => setOpen(true)} sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200 }}>Tutor</Fab>
    <Modal open={open} onClose={close}>
      <Paper role="dialog" aria-modal="true" aria-labelledby="study-tutor-title" square elevation={16}
        sx={{ position: 'fixed', right: 0, top: viewport?.top ?? 0, width: { xs: '100%', sm: 440 }, maxWidth: '100vw', height: viewport ? `${viewport.height}px` : '100dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <Stack sx={{ flex: 1, minHeight: 0 }}>
        <Stack spacing={1} sx={{ px: 2, py: 1, flexShrink: 0, borderBottom: 1, borderColor: 'divider' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography id="study-tutor-title" variant="h5" component="h2">Study tutor</Typography><Button onClick={close}>Close</Button></Stack>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" role="group" aria-label="Study tutor mode">
          <Button variant={interactive ? 'outlined' : 'contained'} aria-pressed={!interactive} onClick={() => setInteractive(false)}>Tutor chat</Button>
          <Button variant={interactive ? 'contained' : 'outlined'} aria-pressed={interactive} onClick={openInteractive}>Interactive avatar</Button>
        </Stack>
        </Stack>
        {interactive ? (open && <LiveRecruiterAvatar variant="study" />) : !supabase ? <Alert severity="info">Study tutor is not configured for this deployment. Your study materials remain available.</Alert> : initializing ? <CircularProgress aria-label="Restoring session"/> : <>
          <Box sx={{ px: 2, py: 1, flexShrink: 0 }}>
            <AvatarPanelHeader title={session ? 'Tutor chat' : 'Guest preview'} status={quotaStatus} detail={quotaReset} />
          </Box>
          <Stack data-testid="tutor-scroll" spacing={1.5} sx={{ px: 2, pb: 1, minHeight: 0, flex: 1, overflowY: 'auto' }}>
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          {avatarState !== 'idle' && <Typography role="status" variant="caption">{avatarState === 'thinking' ? 'Thinking…' : 'Speaking…'}</Typography>}
          {!speechSupported && <Typography variant="caption" color="text.secondary">Voice reading is not supported in this browser.</Typography>}
          {session ? <>
            <Typography variant="body2">{session.user.email}</Typography><Button onClick={() => void logout()}>Sign out</Button>
            <Button onClick={() => setShowPasswordForm(value => !value)}>Set sign-in password</Button>
            {showPasswordForm && <Box component="form" onSubmit={e => { e.preventDefault(); void savePassword(); }}><Stack spacing={1}>
              <TextField label="New sign-in password" type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} helperText="Use at least 12 characters. Useful after accepting an invitation." inputProps={{ minLength: 12 }} required />
              <Button type="submit" disabled={authBusy || newPassword.length < 12}>Save password</Button>
            </Stack></Box>}
            {checking && <CircularProgress size={24} aria-label="Checking usage"/>}

            <Button disabled={checking || sending} onClick={() => { setError(''); void refreshUsage(); }}>Refresh usage</Button>
            {exhausted && <Alert severity="info">Daily limit reached. Your quota will refresh automatically at the reset time.</Alert>}
          </> : <>
            {!guestExhausted && !showAuthForm && <Button onClick={() => setShowAuthForm(true)}>Sign in / Create account</Button>}
            {showAuthForm && loginForm}
            {checking && <CircularProgress size={24} aria-label="Checking usage"/>}
          </>}
          {transcript}
          </Stack>
          <Box data-testid="tutor-composer-footer" sx={{ px: 2, pt: 1, pb: 'max(8px, env(safe-area-inset-bottom))', flexShrink: 0, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
            {guestExhausted ? (
              <Stack spacing={0.75}>
                <Button variant="contained" onClick={openInteractive}>Try Interactive avatar</Button>
                {!showAuthForm && <Button onClick={() => setShowAuthForm(true)}>Sign in / Create account</Button>}
              </Stack>
            ) : composer}
          </Box>
        </>}
      </Stack>
      </Paper>
    </Modal>
  </>;
}
