export interface AvatarWalkthrough {
  personaPrompt: string;
  talkingPoints: string[];
  videoScript: string;
  embedUrl?: string;
}

export interface Project {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  architectureHighlights: string[];
  techStack: string[];
  repoUrl: string;
  liveUrl: string;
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
    avatarWalkthrough: {
      personaPrompt: 'You are a pragmatic staff frontend engineer explaining the RvaleLabs certification platform to a technical recruiter. Be concise, concrete, and connect architecture choices to learner outcomes.',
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
    title: 'Agent Mission Control (AMC)',
    tagline: 'A control plane for coordinating local macOS and cloud agents.',
    summary: 'A FastAPI and SQLite operations layer that tracks missions, routes work to local or cloud agents, and reaches remote macOS execution through a Tailscale SSH bridge.',
    architectureHighlights: [
      'FastAPI exposes a typed operational API for mission state, task assignment, and agent coordination.',
      'SQLite provides a lightweight durable control-plane store that is easy to run locally and back up.',
      'Docker packages the service while Tailscale SSH bridges isolated local macOS capabilities into cloud workflows.',
    ],
    techStack: ['FastAPI', 'Python', 'SQLite', 'Docker', 'Tailscale SSH', 'macOS', 'Cloud Agents'],
    repoUrl: '',
    liveUrl: '',
    avatarWalkthrough: {
      personaPrompt: 'You are a platform engineer explaining Agent Mission Control to a recruiter. Emphasize orchestration, boundaries, reliability, and why the design supports both local and cloud execution.',
      talkingPoints: [
        'Frame AMC as a control plane rather than another autonomous agent.',
        'Explain why SQLite and FastAPI are appropriate for a focused, observable mission ledger.',
        'Describe Tailscale SSH as the secure bridge for capabilities that must remain on macOS.',
      ],
      videoScript: 'Agent Mission Control coordinates work across environments that cannot all run in the same place. FastAPI provides the control-plane API, SQLite records mission and task state, and Docker makes the service repeatable. When a task needs local macOS access, a Tailscale SSH bridge connects the cloud workflow to that capability without flattening the security boundary. AMC is designed around explicit missions, auditable transitions, and replaceable agent workers.',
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
    avatarWalkthrough: {
      personaPrompt: 'You are a security-minded SRE walking a recruiter through an enterprise-style homelab. Explain how security, availability, and infrastructure telemetry reinforce each other.',
      talkingPoints: [
        'Differentiate Wazuh security events from Prometheus service and infrastructure metrics.',
        'Explain why black-box and Omada exporters add useful user-path and network context.',
        'Describe the value of a multi-node hybrid mesh for practicing failure modes and operations.',
      ],
      videoScript: 'This stack treats a homelab like a small enterprise environment. Wazuh v4.14.10 provides SIEM and endpoint detection, while Prometheus collects metrics from infrastructure, network devices, and black-box probes. Grafana brings those signals together so a service outage, a network change, and a security event can be investigated in the same operational context. The hybrid mesh makes the system useful for practicing secure, observable distributed operations.',
    },
  },
  {
    id: 'shared-agent-brain',
    title: 'Shared Agent Brain & Multi-Agent Workflows',
    tagline: 'Reusable identity, skills, and task-grouped orchestration for agents.',
    summary: 'A shared operating model for agent personas, reusable skills, workspace context, and delegated task groups so multiple agents can collaborate without losing continuity.',
    architectureHighlights: [
      'Centralized persona and skill definitions make behavior consistent across agents and sessions.',
      'Task groups separate parallel responsibilities while preserving a shared project context and handoff points.',
      'Explicit orchestration conventions make delegation, review, and recovery repeatable instead of ad hoc.',
    ],
    techStack: ['Agent Orchestration', 'Shared Context', 'Reusable Skills', 'Task Groups', 'Delegation', 'Workflow Design'],
    repoUrl: '',
    liveUrl: '',
    avatarWalkthrough: {
      personaPrompt: 'You are an AI platform architect explaining a shared agent brain to a recruiter. Focus on consistency, context management, delegation, and operational safety.',
      talkingPoints: [
        'Explain how shared persona and skill contracts reduce behavior drift between agents.',
        'Describe task groups as a way to parallelize work without losing ownership or context.',
        'Connect explicit handoffs and review points to reliable multi-agent operations.',
      ],
      videoScript: 'The shared agent brain is the operating model behind repeatable multi-agent work. Personas establish how an agent should reason and communicate, skills package reusable capabilities, and task groups make parallel work visible. Instead of treating every session as a blank slate, the workflow preserves context and defines clear handoffs. That makes delegation more predictable, reviewable, and easier to recover when a task changes direction.',
    },
  },
];
