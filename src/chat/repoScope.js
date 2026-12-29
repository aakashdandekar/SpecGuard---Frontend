const RESERVED_OWNERS = new Set([
  'settings',
  'notifications',
  'explore',
  'marketplace',
  'sponsors',
  'topics',
  'trending',
  'collections',
  'issues',
  'pulls',
  'new',
  'login',
  'signup',
  'organizations',
  'features',
  'pricing',
  'about'
]);

const VALID_SEGMENT = /^[A-Za-z0-9._-]+$/;

export function parseGitHubRepoUrl(raw) {
  const input = (raw || '').trim();
  if (!input) return null;

  let pathPart = '';
  if (/^https?:\/\//i.test(input) || /^github\.com\//i.test(input)) {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    try {
      const url = new URL(normalized);
      const host = url.hostname.toLowerCase();
      if (host !== 'github.com' && host !== 'www.github.com') return null;
      pathPart = url.pathname;
    } catch {
      return null;
    }
  } else if (/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+(?:\.git)?\/?$/.test(input)) {
    pathPart = `/${input}`;
  } else {
    return null;
  }

  const segments = pathPart.split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const owner = segments[0];
  const rawRepo = segments[1].replace(/\.git$/i, '');

  if (
    !owner ||
    !rawRepo ||
    RESERVED_OWNERS.has(owner.toLowerCase()) ||
    !VALID_SEGMENT.test(owner) ||
    !VALID_SEGMENT.test(rawRepo)
  ) {
    return null;
  }

  const fullName = `${owner}/${rawRepo}`;
  return {
    owner,
    name: rawRepo,
    fullName,
    url: `https://github.com/${fullName}`
  };
}

export function findMismatchedGitHubRepo(text, scopedRepo) {
  if (!scopedRepo || !text) return null;
  const regex = /(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)/gi;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const owner = match[1];
    const repo = match[2].replace(/\.git$/i, '');
    if (RESERVED_OWNERS.has(owner.toLowerCase())) continue;
    const candidate = `${owner}/${repo}`;
    if (candidate.toLowerCase() !== scopedRepo.fullName.toLowerCase()) {
      return candidate;
    }
  }
  return null;
}
