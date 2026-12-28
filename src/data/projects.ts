export interface AvatarWalkthrough {
  personaPrompt: string;
  talkingPoints: string[];
  videoScript: string;
  embedUrl?: string;
}

export interface WalkthroughVideo {
  src: string;
  poster: string;
  title: string;
}

function walkthroughVideo(file: string, title: string): WalkthroughVideo {
  return { src: `/videos/${file}.mp4`, poster: `/videos/${file}.webp`, title };
}

export const introVideo = walkthroughVideo('01-intro', 'Portfolio introduction');

const agentVideo = walkthroughVideo('03-agent-control-plane-and-brain', 'Agent Mission Control (AMC) & Shared Agent Brain');

export interface Project {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  architectureHighlights: string[];
  techStack: string[];
  repoUrl: string;
  liveUrl: string;
  video: WalkthroughVideo;
  avatarWalkthrough: AvatarWalkthrough;
}

// Keep portfolio content in this file so project facts and avatar scripts can be
// edited without changing the presentation components.
export const projects: Project[] = [
  {
    id: 'rvalelabs-certification-study-platform',
    title: 'RvaleLabs Certification Study Platform',
    tagline: 'A production-ready certification learning platform with an AI study companion.',
    summary: 'A React and TypeScript learning experience deployed to GitHub Pages with Supabase authentication, quota-aware tutor access, and focused preparation tracks for AWS SAA-C03, CCNA, JNCIA, Security+, and SC-200.',
    architectureHighlights: [
      'Create React App and React Router serve a root-domain single-page application with GitHub Pages deep-link recovery.',
      'Supabase Auth and an Edge Function keep browser configuration public while keeping provider and service secrets server-side.',
      'Study flows share typed question, attempt, flashcard, cheat-sheet, and quota models across the UI.',
    ],
    techStack: ['React', 'TypeScript', 'Material UI', 'Supabase', 'GitHub Pages', 'AWS SAA-C03', 'CCNA', 'JNCIA', 'Security+', 'SC-200', 'AI Study Tutor'],
    repoUrl: '',
    liveUrl: 'https://rvalelabs.io',
    video: walkthroughVideo('02-cert-study-platform', 'RvaleLabs Certification Study Platform'),
    avatarWalkthrough: {
      personaPrompt: 'Guide a technical recruiter from an Enterprise Technical Support II perspective. Connect certification prep, cloud authentication, and the AI Study Tutor to practical troubleshooting and learner outcomes.',
      talkingPoints: [
        'Explain how a typed React domain model supports several certification tracks without duplicating study workflows.',
        'Describe the Supabase Auth, Edge Function, quota, and guest-preview boundary.',
        'Show how root-domain routing and the CNAME deployment path make GitHub Pages production-ready.',
      ],
      videoScript: 'RvaleLabs turns certification preparation into a focused, measurable study loop. The React and TypeScript frontend keeps exams, flashcards, cheat sheets, weak-spot review, and the AI Study Tutor in one consistent experience. Supabase handles authentication and protected tutor requests, while server-side quotas and provider secrets stay in the Edge Function. The result is a small but production-minded platform that is easy to extend with new tracks and AI experiences.',
    },
  },
  {
    id: 'agent-mission-control',
    title: agentVideo.title,
    tagline: 'Auditable missions and repeatable handoffs for AI agents.',
    summary: 'AMC assigns and tracks missions across environments. The Shared Agent Brain gives workers reusable skills and project context so they can hand off work without starting over.',
    architectureHighlights: [
      'FastAPI assigns tasks and SQLite keeps an auditable mission history.',
      'Docker packages the control plane; Tailscale SSH bridges cloud workflows to local macOS workers.',
      'Shared personas, reusable skills, and task groups define ownership, handoffs, and review points.',
    ],
    techStack: ['Python / FastAPI', 'SQLite', 'Docker', 'Tailscale SSH', 'macOS', 'Agent Orchestration', 'Shared Context', 'Reusable Skills'],
    repoUrl: '',
    liveUrl: '',
    video: agentVideo,
    avatarWalkthrough: {
      personaPrompt: 'Guide a technical recruiter from an Enterprise Technical Support II perspective. Explain how network boundaries, auditable task state, and shared agent context make local and cloud AI workloads easier to support.',
      talkingPoints: [
        'Explain how FastAPI and SQLite make mission assignment and progress easy to trace.',
        'Describe how Tailscale SSH connects cloud workflows to macOS workers without moving local capabilities to the cloud.',
        'Show how shared context, reusable skills, and task groups make handoffs easier to review and resume.',
      ],
      videoScript: 'Agent Mission Control decides where work runs. FastAPI assigns missions, SQLite records progress, and a Tailscale SSH bridge connects cloud workflows to local macOS workers when needed. The Shared Agent Brain provides the context workers need to pick up a task: personas, reusable skills, and task groups with clear ownership and review points. Together they make delegated work easier to trace, hand off, and resume.',
    },
  },
  {
    id: 'enterprise-homelab-siem-observability',
    title: 'Enterprise Homelab & SIEM Observability Stack',
    tagline: 'Hybrid infrastructure telemetry, detection, and service health in one mesh.',
    summary: 'A multi-node hybrid cloud/local observability environment combining Wazuh v4.14.10 SIEM, Prometheus, Grafana, Blackbox and Omada exporters, and operational dashboards.',
    architectureHighlights: [
      'Wazuh centralizes endpoint security telemetry and detection workflows across the lab estate.',
      'Prometheus exporters turn infrastructure, network, and black-box service health into queryable metrics.',
      'Grafana dashboards connect security signals with availability and topology context across local and cloud nodes.',
    ],
    techStack: ['Wazuh v4.14.10', 'Prometheus', 'Grafana', 'Blackbox Exporter', 'Omada Exporter', 'Hybrid Cloud', 'Linux'],
    repoUrl: '',
    liveUrl: '',
    video: walkthroughVideo('04-homelab-siem-stack', 'Enterprise Homelab & SIEM Observability Stack'),
    avatarWalkthrough: {
      personaPrompt: 'Guide a technical recruiter from an Enterprise Technical Support II and network operations perspective. Show how the hybrid cloud lab connects network health, availability, and security telemetry during troubleshooting.',
      talkingPoints: [
        'Differentiate Wazuh security events from Prometheus service and infrastructure metrics.',
        'Explain why black-box and Omada exporters add useful user-path and network context.',
        'Describe the value of a multi-node hybrid mesh for practicing failure modes and operations.',
      ],
      videoScript: 'This stack treats a homelab like a small enterprise environment. Wazuh v4.14.10 provides SIEM and endpoint detection, while Prometheus collects metrics from infrastructure, network devices, and black-box probes. Grafana brings those signals together so a service outage, a network change, and a security event can be investigated in the same operational context. The hybrid mesh makes the system useful for practicing secure, observable distributed operations.',
    },
  },
];
