import { fireEvent, render, screen } from '@testing-library/react';
import TutorAvatar, { AvatarPanelHeader } from './TutorAvatar';

test('renders a decorative static portrait and preserves Rei fallback on image failure', () => {
  render(<TutorAvatar />);
  const portrait = screen.getByTestId('tutor-avatar');
  expect(portrait).toHaveAttribute('aria-hidden', 'true');
  const image = screen.getByAltText('');
  expect(image).toHaveAttribute('src', '/rei-placeholder.svg');
  fireEvent.error(image);
  expect(screen.getByText('Rei')).toBeVisible();
});

test('the shared header exposes the mode-specific status even without the portrait', () => {
  render(<AvatarPanelHeader title="Sandbox preview" status="0 of 8 questions used" showPortrait={false} />);
  expect(screen.getByRole('status')).toHaveTextContent('0 of 8 questions used');
  expect(screen.queryByTestId('tutor-avatar')).not.toBeInTheDocument();
});
