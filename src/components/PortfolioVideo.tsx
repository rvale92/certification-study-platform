import React, { useId, useRef } from 'react';
import { Box, ButtonBase, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import { Close, PlayArrow } from '@mui/icons-material';
import type { WalkthroughVideo } from '../data/projects';

interface ThumbnailProps {
  video: WalkthroughVideo;
  hero?: boolean;
  onOpen: (clip: WalkthroughVideo) => void;
  onPreviewStart: (player: HTMLVideoElement, src: string) => void;
  onPreviewEnd: (player: HTMLVideoElement) => void;
}

export function PortfolioVideoThumbnail({ video, hero = false, onOpen, onPreviewStart, onPreviewEnd }: ThumbnailProps) {
  const playerRef = useRef<HTMLVideoElement>(null);

  return (
    <ButtonBase
      aria-label={`Play ${video.title}`}
      aria-haspopup="dialog"
      onClick={() => onOpen(video)}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && playerRef.current && window.matchMedia?.('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
          onPreviewStart(playerRef.current, video.src);
        }
      }}
      onPointerLeave={() => { if (playerRef.current) onPreviewEnd(playerRef.current); }}
      sx={{
        position: 'relative', display: 'block', width: '100%', aspectRatio: '16 / 9',
        overflow: 'hidden', bgcolor: 'common.black', borderRadius: hero ? 2 : 0,
        '&.Mui-focusVisible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: '-4px' },
        '&:hover .portfolio-play, &.Mui-focusVisible .portfolio-play': { bgcolor: 'rgba(0, 0, 0, .88)' },
      }}
    >
      {hero ? (
        <Box component="img" src={video.poster} alt="" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <Box component="video" ref={playerRef} poster={video.poster} aria-hidden="true" muted playsInline loop preload="metadata"
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
      )}
      <Box className="portfolio-play" aria-hidden="true" sx={{ position: 'absolute', left: 12, bottom: 12, display: 'flex', alignItems: 'center', gap: 0.5, borderRadius: 8, bgcolor: 'rgba(0, 0, 0, .72)', color: 'common.white', px: 1.25, py: 0.5 }}>
        <PlayArrow fontSize={hero ? 'medium' : 'small'} />
        {hero && <Typography component="span" variant="button">Play introduction</Typography>}
      </Box>
    </ButtonBase>
  );
}

export function PortfolioVideoDialog({ video, onClose }: { video: WalkthroughVideo | null; onClose: () => void }) {
  const titleId = useId();
  const playerRef = useRef<HTMLVideoElement>(null);
  const close = () => {
    const player = playerRef.current;
    if (player && !player.paused) player.pause();
    onClose();
  };

  return (
    <Dialog open={Boolean(video)} onClose={close} aria-labelledby={titleId} maxWidth="md" fullWidth
      PaperProps={{ sx: { m: { xs: 1, sm: 3 }, width: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 48px)' } } }}>
      {video && (
        <>
          <DialogTitle id={titleId} sx={{ pr: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            {video.title}
            <IconButton aria-label="Close video" onClick={close}><Close /></IconButton>
          </DialogTitle>
          <DialogContent sx={{ p: { xs: 1, sm: 2 } }}>
            <Box component="video" ref={playerRef} src={video.src} poster={video.poster} aria-label={`${video.title} video`} controls autoPlay playsInline preload="metadata"
              sx={{ display: 'block', width: '100%', maxHeight: '70vh', aspectRatio: '16 / 9', bgcolor: 'common.black', borderRadius: 1 }} />
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}
