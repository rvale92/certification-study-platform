import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Portfolio from './Portfolio';

const study = 'RvaleLabs Certification Study Platform';
const agent = 'Agent Mission Control (AMC) & Shared Agent Brain';
const homelab = 'Enterprise Homelab & SIEM Observability Stack';
const walkthrough = () => screen.getByRole('region', { name: 'AI Avatar Walkthrough' });
const thumbnail = (project: string) => within(screen.getByRole('article', { name: project })).getByRole('button', { name: /^Play / });
const player = (title: string) => within(screen.getByRole('dialog', { name: title })).getByLabelText(`${title} video`) as HTMLVideoElement;

it('puts the intro before the first project card and opens it in the lightbox', () => {
  render(<Portfolio />);
  const hero = screen.getByRole('button', { name: 'Play Portfolio introduction' });
  expect(hero.compareDocumentPosition(thumbnail(study))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.click(hero);
  expect(player('Portfolio introduction')).toHaveAttribute('src', '/videos/01-intro.mp4');
});

it.each([
  [study, study, '02-cert-study-platform.mp4'],
  [agent, agent, '03-agent-control-plane-and-brain.mp4'],
  [homelab, homelab, '04-homelab-siem-stack.mp4'],
])('opens the correct video with controls and sound from %s', (project, title, file) => {
  render(<Portfolio />);
  fireEvent.click(thumbnail(project));
  const video = player(title);
  expect(video).toHaveAttribute('src', `/videos/${file}`);
  expect(video).toHaveAttribute('controls');
  expect(video).toHaveAttribute('playsinline');
  expect(video).toHaveAttribute('autoplay');
  expect(video.muted).toBe(false);
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  expect(video).not.toBeInTheDocument();
});

it('renders one unified agent card with a single avatar action and the shared poster', () => {
  render(<Portfolio />);
  expect(screen.getAllByRole('article')).toHaveLength(3);
  const card = within(screen.getByRole('article', { name: agent }));
  const ask = card.getByRole('button', { name: 'Ask My AI Avatar About This Project' });
  fireEvent.click(ask);
  expect(within(walkthrough()).getByText(`Selected project: ${agent}`)).toBeVisible();
  fireEvent.click(card.getByRole('button', { name: `Play ${agent}` }));
  expect(player(agent)).toHaveAttribute('poster', '/videos/03-agent-control-plane-and-brain.webp');
});

it('preserves Live site and focuses the avatar walkthrough for the selected project', () => {
  render(<Portfolio />);
  const liveSite = screen.getByRole('link', { name: 'Live site' });
  expect(liveSite).toHaveAttribute('href', 'https://rvalelabs.io');
  expect(liveSite).toHaveClass('MuiButton-outlined');
  const card = screen.getByRole('article', { name: homelab });
  fireEvent.click(within(card).getByRole('button', { name: 'Ask My AI Avatar About This Project' }));
  expect(walkthrough()).toHaveFocus();
  expect(within(walkthrough()).getByText(`Selected project: ${homelab}`)).toBeVisible();
  fireEvent.click(screen.getByRole('tab', { name: 'Live mode' }));
  expect(screen.getByRole('tabpanel', { name: 'Live mode' })).toBeVisible();
});

function pointer(target: HTMLElement, type: 'pointerover' | 'pointerout', pointerType = 'mouse') {
  const event = new MouseEvent(type, { bubbles: true });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  fireEvent(target, event);
}

it('loads only the hovered preview, plays it silently, and stops it on leave or modal open', () => {
  const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  const matchMedia = jest.fn().mockReturnValue({ matches: true });
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia });
  const played: HTMLMediaElement[] = [];
  const play = jest.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    played.push(this);
    return Promise.resolve();
  });
  const pause = jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  try {
    render(<Portfolio />);
    const first = thumbnail(study);
    const second = thumbnail(homelab);
    pointer(first, 'pointerover', 'touch');
    expect(play).not.toHaveBeenCalled();
    matchMedia.mockReturnValueOnce({ matches: false });
    pointer(first, 'pointerover');
    expect(play).not.toHaveBeenCalled();
    pointer(first, 'pointerover');
    const preview = played[0];
    expect(preview).toHaveAttribute('src', '/videos/02-cert-study-platform.mp4');
    expect(preview).toHaveAttribute('poster', '/videos/02-cert-study-platform.webp');
    expect(preview).toHaveAttribute('preload', 'metadata');
    expect(preview).toHaveAttribute('playsinline');
    expect(preview).toHaveAttribute('loop');
    expect(preview.muted).toBe(true);
    pointer(second, 'pointerover');
    const other = played[1];
    expect(pause.mock.instances).toEqual([preview]);
    pointer(second, 'pointerout');
    expect(pause.mock.instances).toEqual([preview, other]);
    pointer(second, 'pointerover');
    fireEvent.click(second);
    expect(pause.mock.instances).toEqual([preview, other, other]);
    expect(player(homelab).muted).toBe(false);
  } finally {
    if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
    else Reflect.deleteProperty(window, 'matchMedia');
    play.mockRestore();
    pause.mockRestore();
  }
});
