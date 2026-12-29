import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import LiveRecruiterAvatar from './LiveRecruiterAvatar';

const mockStart = jest.fn<Promise<void>, []>();
const mockStop = jest.fn().mockResolvedValue(undefined);
const mockAttach = jest.fn();
const mockMessage = jest.fn();
const mockListeners = new Map<string, () => void>();
const mockSession = jest.fn();

jest.mock('@heygen/liveavatar-web-sdk', () => ({
  SessionEvent: { SESSION_STREAM_READY: 'stream', SESSION_DISCONNECTED: 'disconnect' },
  LiveAvatarSession: function (token: string, config: unknown) {
    mockSession(token, config);
    return {
      start: mockStart,
      stop: mockStop,
      attach: mockAttach,
      message: mockMessage,
      on: (name: string, callback: () => void) => mockListeners.set(name, callback),
      off: (name: string) => mockListeners.delete(name),
    };
  },
}));

const endpoint = 'https://api.example.test/api/liveavatar/token';
const initialFetch = global.fetch;
const mockFetch = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  mockListeners.clear();
  mockStart.mockImplementation(async () => { mockListeners.get('stream')?.(); });
  mockFetch.mockResolvedValue({ ok: true, json: async () => ({ sessionToken: 'mock-session-token', maxDurationSeconds: 60 }) });
  global.fetch = mockFetch;
});

afterEach(() => {
  global.fetch = initialFetch;
  jest.useRealTimers();
});

it('starts without sign-in or device capture, then limits prompt and typed questions to eight', async () => {
  const { unmount } = render(<LiveRecruiterAvatar endpoint={endpoint} sandboxPreview />);
  expect(screen.getByText(/no sign-in needed/i)).toBeVisible();
  expect(screen.getByText('Sandbox preview')).toBeVisible();
  expect(screen.getByTestId('tutor-avatar')).toBeVisible();
  expect(screen.queryByRole('combobox', { name: 'Suggested questions' })).not.toBeInTheDocument();
  expect(mockFetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Start live avatar' }));
  await screen.findByText('0 of 8 questions used');
  expect(mockFetch).toHaveBeenCalledWith(endpoint, expect.objectContaining({ method: 'POST', credentials: 'omit' }));
  expect(mockSession).toHaveBeenCalledWith('mock-session-token', { voiceChat: { autoStart: false }, video: { defaultCameraEnabled: false }, autoKeepAlive: false });
  expect(mockAttach).toHaveBeenCalledWith(screen.getByLabelText('Live portfolio avatar'));
  expect(screen.queryByTestId('tutor-avatar')).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'How are tasks assigned?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Ask', exact: true }));
  expect(mockMessage).toHaveBeenCalledWith('How are tasks assigned?');
  const question = screen.getByRole<HTMLOptionElement>('option', { name: 'Role fit' }).value;
  for (let i = 0; i < 7; i += 1) fireEvent.change(screen.getByRole('combobox', { name: 'Suggested questions' }), { target: { value: question } });
  expect(mockMessage).toHaveBeenCalledTimes(8);
  expect(screen.getByText(/question limit reached/i)).toBeVisible();
  unmount();
  await waitFor(() => expect(mockStop).toHaveBeenCalledTimes(1));
  expect(mockListeners.size).toBe(0);
});

it('ends from the header and returns to the portrait without a stream', async () => {
  render(<LiveRecruiterAvatar endpoint={endpoint} variant="study" />);
  fireEvent.click(screen.getByRole('button', { name: 'Start live avatar' }));
  await screen.findByText('0 of 8 questions used');
  expect(screen.getByRole('option', { name: 'Study routine' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'End session' }));
  await waitFor(() => expect(mockStop).toHaveBeenCalledTimes(1));
  expect(screen.getByTestId('tutor-avatar')).toBeVisible();
  expect(screen.queryByLabelText('Live study avatar')).not.toBeInTheDocument();
});

it('ends the session at its timeout', async () => {
  jest.useFakeTimers();
  render(<LiveRecruiterAvatar endpoint={endpoint} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start live avatar' }));
  await screen.findByText('0 of 8 questions used');
  await act(async () => { jest.advanceTimersByTime(60_000); });
  expect(screen.getByText(/reached its time limit/i)).toBeVisible();
  expect(mockStop).toHaveBeenCalledTimes(1);
});

it('stops a session that connects after the visitor leaves the tab', async () => {
  let resolve!: () => void;
  mockStart.mockImplementation(() => new Promise<void>((done) => { resolve = done; }));
  const { unmount } = render(<LiveRecruiterAvatar endpoint={endpoint} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start live avatar' }));
  await waitFor(() => expect(mockStart).toHaveBeenCalledTimes(1));
  unmount();
  resolve();
  await waitFor(() => expect(mockStop).toHaveBeenCalledTimes(1));
});

it('explains a rate limit without opening WebRTC', async () => {
  mockFetch.mockResolvedValue({ ok: false, status: 429 });
  render(<LiveRecruiterAvatar endpoint={endpoint} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start live avatar' }));
  expect(await screen.findByText(/live session limit was reached/i)).toBeVisible();
  expect(mockSession).not.toHaveBeenCalled();
});
