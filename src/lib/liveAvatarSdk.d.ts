export const SessionEvent: {
  readonly SESSION_STREAM_READY: 'session.stream_ready';
  readonly SESSION_DISCONNECTED: 'session.disconnected';
};

type Event = typeof SessionEvent[keyof typeof SessionEvent];

export class LiveAvatarSession {
  constructor(token: string, config: {
    voiceChat: { autoStart: boolean };
    video: { defaultCameraEnabled: boolean };
    autoKeepAlive: boolean;
  });
  start(): Promise<void>;
  stop(): Promise<void>;
  on(event: Event, callback: () => void): this;
  off(event: Event, callback: () => void): this;
  attach(player: HTMLMediaElement): void;
  message(text: string): string;
}
