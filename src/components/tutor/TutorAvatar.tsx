import { useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

const base = process.env.PUBLIC_URL ?? '';
const portrait = process.env.REACT_APP_REI_PORTRAIT_URL?.trim() || `${base}/rei-placeholder.svg`;
export default function TutorAvatar() {
  const [failed, setFailed] = useState(false);
  return (
    <Box data-testid="tutor-avatar" aria-hidden="true" sx={{ position: 'relative', display: 'grid', placeItems: 'center', width: 48, height: 48, flexShrink: 0, borderRadius: 2, overflow: 'hidden', bgcolor: 'action.selected', color: 'text.primary', fontWeight: 700 }}>
      Rei
      {!failed && <Box component="img" src={portrait} alt="" onError={() => setFailed(true)} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
    </Box>
  );
}

export function AvatarPanelHeader({ title, status, detail, action, showPortrait = true }: { title: string; status: string; detail?: string; action?: ReactNode; showPortrait?: boolean }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
      {showPortrait && <TutorAvatar />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2">{title}</Typography>
        <Typography role="status" variant="body2" color="text.secondary">{status}</Typography>
        {detail && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{detail}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}
