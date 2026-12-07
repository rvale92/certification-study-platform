import React, { useState } from 'react';
import { Box, Button, Card, CardActions, CardContent, Chip, Container, Divider, Grid, Link, Stack, Typography } from '@mui/material';
import { ArrowOutward, SmartToy } from '@mui/icons-material';
import AvatarWalkthroughPanel from './AvatarWalkthroughPanel';
import { projects, Project } from '../data/projects';

export default function Portfolio() {
  const [selectedProject, setSelectedProject] = useState<Project>(projects[0]);

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h2" component="h1" gutterBottom>Portfolio</Typography>
        <Typography variant="h5" color="text.secondary" sx={{ maxWidth: 900 }}>
          A technical portfolio of production-minded learning systems, agent infrastructure, and observable hybrid environments.
        </Typography>
      </Box>

      <AvatarWalkthroughPanel selectedProject={selectedProject} />

      <Grid container spacing={3}>
        {projects.map((project) => (
          <Grid item xs={12} md={6} key={project.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderTop: `4px solid ${project.id === selectedProject.id ? '#db2777' : '#2563eb'}` }}>
              <CardContent sx={{ flexGrow: 1 }}>
                <Typography variant="h4" component="h2" gutterBottom>{project.title}</Typography>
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
              <CardActions sx={{ px: 2, pb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Button variant="contained" startIcon={<SmartToy />} onClick={() => setSelectedProject(project)}>Ask My AI Avatar About This Project</Button>
                {project.liveUrl && <Button component={Link} href={project.liveUrl} target="_blank" rel="noopener noreferrer" endIcon={<ArrowOutward />}>Live site</Button>}
                {project.repoUrl && <Button component={Link} href={project.repoUrl} target="_blank" rel="noopener noreferrer" endIcon={<ArrowOutward />}>Repository</Button>}
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
