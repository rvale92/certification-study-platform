import React, { useMemo, useState } from 'react';
import { Alert, Box, Button, Divider, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { AutoAwesome, LiveTv, Send } from '@mui/icons-material';
import type { Project } from '../data/projects';

interface AvatarWalkthroughPanelProps {
  selectedProject: Project;
}

function promptFor(project: Project, talkingPoint: string): string {
  return `Act as my technical portfolio guide. Explain this project to a recruiter in a concise, technically accurate way. Project: ${project.title}. Focus on: ${talkingPoint}`;
}

export default function AvatarWalkthroughPanel({ selectedProject }: AvatarWalkthroughPanelProps) {
  const [mode, setMode] = useState<'guided' | 'live'>('guided');
  const configuredEmbedUrl = process.env.REACT_APP_AVATAR_EMBED_URL?.trim();
  const embedUrl = selectedProject.avatarWalkthrough.embedUrl || configuredEmbedUrl;
  const recruiterPrompts = useMemo(() => selectedProject.avatarWalkthrough.talkingPoints.slice(0, 3), [selectedProject]);

  const sendToStudyTutor = (prompt: string) => {
    window.dispatchEvent(new CustomEvent('rvalelabs:study-tutor-prompt', { detail: { prompt } }));
  };

  return (
    <Paper elevation={4} sx={{ p: { xs: 2, md: 3 }, mb: 4, borderTop: '4px solid', borderColor: 'secondary.main' }}>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="overline" color="secondary.main">Portfolio guide</Typography>
            <Typography variant="h4" component="h2">AI Avatar Walkthrough</Typography>
            <Typography color="text.secondary">Selected project: {selectedProject.title}</Typography>
          </Box>
          <Tabs value={mode} onChange={(_, value: 'guided' | 'live') => setMode(value)} aria-label="Avatar walkthrough mode">
            <Tab value="guided" label="Guided" icon={<AutoAwesome />} iconPosition="start" />
            <Tab value="live" label="Live mode" icon={<LiveTv />} iconPosition="start" />
          </Tabs>
        </Stack>

        {mode === 'live' ? (
          embedUrl ? (
            <Box sx={{ aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 2, bgcolor: 'common.black' }}>
              <iframe title={`Interactive AI avatar for ${selectedProject.title}`} src={embedUrl} allow="microphone; camera; autoplay" style={{ width: '100%', height: '100%', border: 0 }} />
            </Box>
          ) : (
            <Alert severity="info">Interactive Live Mode is ready for a WebRTC, iframe, or provider SDK mount. Add <code>REACT_APP_AVATAR_EMBED_URL</code> to enable the hosted embed; Guided Walkthrough Mode is available now.</Alert>
          )
        ) : (
          <Stack spacing={2}>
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
      </Stack>
    </Paper>
  );
}
