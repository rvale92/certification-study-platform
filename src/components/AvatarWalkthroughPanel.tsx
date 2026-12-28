import React, { useId } from 'react';
import { Alert, Box, Button, Divider, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { AutoAwesome, LiveTv, PlayCircleOutline, Send } from '@mui/icons-material';
import type { Project } from '../data/projects';

export type WalkthroughMode = 'guided' | 'live' | 'video';

interface AvatarWalkthroughPanelProps {
  selectedProject: Project;
  mode: WalkthroughMode;
  onModeChange: (mode: WalkthroughMode) => void;
  onOpenIntro: () => void;
  panelRef: React.Ref<HTMLDivElement>;
}

function promptFor(project: Project, talkingPoint: string): string {
  return `${project.avatarWalkthrough.personaPrompt} Project: ${project.title}. Focus on: ${talkingPoint}`;
}

export default function AvatarWalkthroughPanel({ selectedProject, mode, onModeChange, onOpenIntro, panelRef }: AvatarWalkthroughPanelProps) {
  const id = useId();
  const configuredEmbedUrl = process.env.REACT_APP_AVATAR_EMBED_URL?.trim();
  const embedUrl = selectedProject.avatarWalkthrough.embedUrl || configuredEmbedUrl;
  const recruiterPrompts = selectedProject.avatarWalkthrough.talkingPoints.slice(0, 3);

  const sendToStudyTutor = (prompt: string) => {
    window.dispatchEvent(new CustomEvent('rvalelabs:study-tutor-prompt', { detail: { prompt } }));
  };

  return (
    <Paper ref={panelRef} role="region" aria-labelledby={`${id}-heading`} tabIndex={-1} elevation={4} sx={{ p: { xs: 2, md: 3 }, mb: 4, scrollMarginTop: 10, borderTop: '4px solid', borderColor: 'secondary.main' }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="overline" color="secondary.main">Portfolio guide</Typography>
          <Typography id={`${id}-heading`} variant="h4" component="h2">AI Avatar Walkthrough</Typography>
          <Typography color="text.secondary">An Enterprise Technical Support II perspective on network operations, applied AI, and hands-on cloud labs.</Typography>
        </Box>
        <Tabs value={mode} onChange={(_, value: WalkthroughMode) => onModeChange(value)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label="Avatar walkthrough mode">
          <Tab id={`${id}-guided`} aria-controls={`${id}-guided-panel`} value="guided" label="Guided" icon={<AutoAwesome />} iconPosition="start" />
          <Tab id={`${id}-live`} aria-controls={`${id}-live-panel`} value="live" label="Live mode" icon={<LiveTv />} iconPosition="start" />
          <Tab id={`${id}-video`} aria-controls={`${id}-video-panel`} value="video" label="Video Walkthrough" icon={<PlayCircleOutline />} iconPosition="start" />
        </Tabs>

        <Box id={`${id}-guided-panel`} role="tabpanel" aria-labelledby={`${id}-guided`} hidden={mode !== 'guided'}>
          {mode === 'guided' && (
            <Stack spacing={2}>
              <Typography color="text.secondary">Selected project: {selectedProject.title}</Typography>
              <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
                <Typography variant="subtitle1" fontWeight={700}>Avatar persona</Typography>
                <Typography color="text.secondary">{selectedProject.avatarWalkthrough.personaPrompt}</Typography>
              </Box>
              <Box>
                <Typography variant="h6" gutterBottom>Walkthrough script</Typography>
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>{selectedProject.avatarWalkthrough.videoScript}</Typography>
              </Box>
              <Divider />
              <Box>
                <Typography variant="h6" gutterBottom>Recruiter Q&A prompts</Typography>
                <Stack spacing={1}>
                  {recruiterPrompts.map((talkingPoint) => (
                    <Stack key={talkingPoint} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
                      <Typography variant="body2">{talkingPoint}</Typography>
                      <Button size="small" startIcon={<Send />} onClick={() => sendToStudyTutor(promptFor(selectedProject, talkingPoint))} sx={{ flexShrink: 0 }}>Ask Study Tutor</Button>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </Stack>
          )}
        </Box>
        <Box id={`${id}-live-panel`} role="tabpanel" aria-labelledby={`${id}-live`} hidden={mode !== 'live'}>
          {mode === 'live' && (
            <Stack spacing={2}>
              <Typography color="text.secondary">Selected project: {selectedProject.title}</Typography>
              {embedUrl ? (
                <Box sx={{ aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 2, bgcolor: 'common.black' }}>
                  <iframe title={`Interactive AI avatar for ${selectedProject.title}`} src={embedUrl} allow="microphone; camera; autoplay" style={{ width: '100%', height: '100%', border: 0 }} />
                </Box>
              ) : (
                <Alert severity="info">Interactive Live Mode is ready for a WebRTC, iframe, or provider SDK mount. Add <code>REACT_APP_AVATAR_EMBED_URL</code> to enable the hosted embed; Guided Walkthrough Mode is available now.</Alert>
              )}
            </Stack>
          )}
        </Box>
        <Box id={`${id}-video-panel`} role="tabpanel" aria-labelledby={`${id}-video`} hidden={mode !== 'video'}>
          {mode === 'video' && (
            <Stack spacing={1} alignItems="flex-start">
              <Typography color="text.secondary">Play the introduction here, or select a project thumbnail above for its walkthrough.</Typography>
              <Button startIcon={<PlayCircleOutline />} onClick={onOpenIntro}>Play portfolio introduction</Button>
            </Stack>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}
