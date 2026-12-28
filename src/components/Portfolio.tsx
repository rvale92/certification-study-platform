import React, { useRef, useState } from 'react';
import { Box, Button, Card, CardActions, CardContent, Chip, Container, Divider, Stack, Typography } from '@mui/material';
import { ArrowOutward, SmartToy } from '@mui/icons-material';
import AvatarWalkthroughPanel, { WalkthroughMode } from './AvatarWalkthroughPanel';
import { PortfolioVideoDialog, PortfolioVideoThumbnail } from './PortfolioVideo';
import { introVideo, projects, Project, WalkthroughVideo } from '../data/projects';

export default function Portfolio() {
  const [selectedProject, setSelectedProject] = useState<Project>(projects[0]);
  const [mode, setMode] = useState<WalkthroughMode>('guided');
  const [expandedVideo, setExpandedVideo] = useState<WalkthroughVideo | null>(null);
  const walkthroughRef = useRef<HTMLDivElement>(null);
  const activePreview = useRef<HTMLVideoElement | null>(null);

  const stopPreview = () => {
    activePreview.current?.pause();
    activePreview.current = null;
  };

  const startPreview = (player: HTMLVideoElement, src: string) => {
    if (expandedVideo || activePreview.current === player) return;
    stopPreview();
    activePreview.current = player;
    if (!player.hasAttribute('src')) player.src = src;
    void player.play().catch(() => { /* Keep the thumbnail usable if playback is blocked. */ });
  };

  const openVideo = (clip: WalkthroughVideo) => {
    stopPreview();
    setExpandedVideo(clip);
  };

  const videoActions = {
    onOpen: openVideo,
    onPreviewStart: startPreview,
    onPreviewEnd: (player: HTMLVideoElement) => { if (activePreview.current === player) stopPreview(); },
  };

  const askAvatar = (project: Project) => {
    setSelectedProject(project);
    if (mode === 'video') setMode('guided');
    walkthroughRef.current?.focus({ preventScroll: true });
    walkthroughRef.current?.scrollIntoView?.({ block: 'start' });
  };

  return (
    <Container maxWidth="xl" disableGutters sx={{ px: { sm: 2, md: 3 } }}>
      <Box component="header" sx={{ mb: { xs: 3, md: 4 } }}>
        <Typography variant="h2" component="h1" sx={{ mb: 1.5, fontSize: { xs: '2rem', sm: '2.75rem' } }}>Portfolio</Typography>
        <Box sx={{ maxWidth: 590, border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
          <PortfolioVideoThumbnail video={introVideo} hero {...videoActions} />
        </Box>
        <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 760 }}>
          A technical portfolio of production-minded learning systems, agent infrastructure, and observable hybrid environments.
        </Typography>
      </Box>

      <Box component="section" aria-label="Projects" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 3, mb: 4 }}>
        {projects.map((project) => (
            <Card key={project.id} component="article" aria-labelledby={`${project.id}-title`} sx={{ display: 'flex', flexDirection: 'column', borderTop: `4px solid ${project.id === selectedProject.id ? '#db2777' : '#2563eb'}` }}>
              <PortfolioVideoThumbnail video={project.video} {...videoActions} />
              <CardContent sx={{ flexGrow: 1 }}>
                <Typography id={`${project.id}-title`} variant="h5" component="h2" gutterBottom>{project.title}</Typography>
                <Typography variant="subtitle1" color="primary.main" gutterBottom>{project.tagline}</Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>{project.summary}</Typography>
                <Typography variant="h6" gutterBottom>Architecture highlights</Typography>
                <Box component="ul" sx={{ pl: 2, mt: 0, mb: 2 }}>
                  {project.architectureHighlights.map((highlight) => <Typography component="li" key={highlight} variant="body2" sx={{ mb: 0.75 }}>{highlight}</Typography>)}
                </Box>
                <Divider sx={{ mb: 2 }} />
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                  {project.techStack.map((technology) => <Chip key={technology} label={technology} size="small" variant="outlined" />)}
                </Stack>
              </CardContent>
              <CardActions disableSpacing sx={{
                px: 2, pb: 2, display: 'grid', gap: 1,
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', alignItems: 'stretch',
                '& .MuiButton-root': { minHeight: 44, px: 2, lineHeight: 1.35 },
              }}>
                <Button variant="contained" startIcon={<SmartToy />} onClick={() => askAvatar(project)}>Ask My AI Avatar About This Project</Button>
                {project.liveUrl && (
                  <Button variant="outlined" href={project.liveUrl} target="_blank" rel="noopener noreferrer" endIcon={<ArrowOutward />}
                    sx={{ borderColor: 'primary.main', '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } }}>
                    Live site
                  </Button>
                )}
                {project.repoUrl && <Button href={project.repoUrl} target="_blank" rel="noopener noreferrer" endIcon={<ArrowOutward />}>Repository</Button>}
              </CardActions>
            </Card>
        ))}
      </Box>
      <AvatarWalkthroughPanel selectedProject={selectedProject} mode={mode} onModeChange={setMode} onOpenIntro={() => openVideo(introVideo)} panelRef={walkthroughRef} />
      <PortfolioVideoDialog video={expandedVideo} onClose={() => setExpandedVideo(null)} />
    </Container>
  );
}
