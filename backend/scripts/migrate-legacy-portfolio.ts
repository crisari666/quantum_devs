/**
 * One-time migration: legacy PHP portfolio → NestJS CMS.
 *
 * Usage:
 *   npx ts-node scripts/migrate-legacy-portfolio.ts \
 *     --api-base http://127.0.0.1:3000/api \
 *     --email admin@example.com \
 *     --password secret
 *
 * Re-attach images to projects already imported without images:
 *   npx ts-node scripts/migrate-legacy-portfolio.ts --fix-images ...
 *
 * Env fallbacks: API_BASE, ADMIN_EMAIL, ADMIN_PASSWORD
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LEGACY_PROJECTS_URL = 'https://quantum-devs.xyz/ajax/getProjects';
const LEGACY_IMG_BASE = 'https://quantum-devs.xyz/assets/img/works/';
const FALLBACK_URL = 'https://quantum-devs.xyz';
const PLACEHOLDER_DESCRIPTION = '—';

type LegacyProject = {
  id: string;
  title: string;
  url: string;
  description: string;
  images: string;
  img_head: string;
  tech: string;
  allow: string;
  date: string;
};

type LegacyResponse = {
  content?: LegacyProject[];
};

type TechnologySeed = {
  name: string;
  iconKey: string;
  category: string;
  image: string;
};

type PaginatedProjects = {
  items: {
    _id: string;
    title: string;
    description: string;
    url: string;
    featured: boolean;
    images: string[];
    technologyIds?: string[];
    technologies?: { _id: string }[];
  }[];
  total: number;
};

const TECHNOLOGY_SEEDS: TechnologySeed[] = [
  {
    name: 'React',
    iconKey: 'react',
    category: 'Frontend',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg',
  },
  {
    name: 'Flutter',
    iconKey: 'flutter',
    category: 'Mobile',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/flutter/flutter-original.svg',
  },
  {
    name: 'Node.js',
    iconKey: 'nodejs',
    category: 'Backend',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg',
  },
  {
    name: 'Python',
    iconKey: 'python',
    category: 'Backend',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg',
  },
  {
    name: 'JavaScript',
    iconKey: 'javascript',
    category: 'Frontend',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg',
  },
  {
    name: 'Google Cloud',
    iconKey: 'googlecloud',
    category: 'Cloud',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/googlecloud/googlecloud-original.svg',
  },
  {
    name: 'Linux',
    iconKey: 'linux',
    category: 'Infrastructure',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/linux/linux-original.svg',
  },
  {
    name: 'MongoDB',
    iconKey: 'mongodb',
    category: 'Database',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mongodb/mongodb-original.svg',
  },
  {
    name: 'MySQL',
    iconKey: 'mysql',
    category: 'Database',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mysql/mysql-original.svg',
  },
  {
    name: 'PHP',
    iconKey: 'php',
    category: 'Backend',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/php/php-original.svg',
  },
  {
    name: 'VPS',
    iconKey: 'ubuntu',
    category: 'Infrastructure',
    image:
      'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/ubuntu/ubuntu-plain.svg',
  },
  {
    name: 'Twilio',
    iconKey: 'twilio',
    category: 'Services',
    image: 'https://www.vectorlogo.zone/logos/twilio/twilio-icon.svg',
  },
];

function parseArgs(): {
  apiBase: string;
  email: string;
  password: string;
  fixImages: boolean;
} {
  const args = process.argv.slice(2);
  let apiBase = process.env.API_BASE ?? 'http://127.0.0.1:3000/api';
  let email = process.env.ADMIN_EMAIL ?? process.env.ADMIN_SEED_EMAIL ?? '';
  let password =
    process.env.ADMIN_PASSWORD ?? process.env.ADMIN_SEED_PASSWORD ?? '';
  let fixImages = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--api-base' && args[i + 1]) {
      apiBase = args[++i];
    } else if (args[i] === '--email' && args[i + 1]) {
      email = args[++i];
    } else if (args[i] === '--password' && args[i + 1]) {
      password = args[++i];
    } else if (args[i] === '--fix-images') {
      fixImages = true;
    }
  }

  if (!email || !password) {
    console.error(
      'Missing credentials. Pass --email and --password or set ADMIN_EMAIL / ADMIN_PASSWORD.',
    );
    process.exit(1);
  }

  return {
    apiBase: apiBase.replace(/\/$/, ''),
    email,
    password,
    fixImages,
  };
}

async function login(
  apiBase: string,
  email: string,
  password: string,
): Promise<string> {
  const res = await fetch(`${apiBase}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`Login failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { accessToken: string };
  return data.accessToken;
}

async function fetchAllAdminProjects(
  apiBase: string,
  token: string,
): Promise<PaginatedProjects['items']> {
  const items: PaginatedProjects['items'] = [];
  let page = 1;
  const limit = 100;
  while (true) {
    const res = await fetch(
      `${apiBase}/admin/projects?page=${page}&limit=${limit}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) {
      throw new Error(`List projects failed: ${res.status}`);
    }
    const data = (await res.json()) as PaginatedProjects;
    items.push(...data.items);
    if (page * limit >= data.total) {
      break;
    }
    page += 1;
  }
  return items;
}

async function fetchExistingTitles(
  apiBase: string,
  token: string,
): Promise<Set<string>> {
  const projects = await fetchAllAdminProjects(apiBase, token);
  return new Set(projects.map((p) => p.title.trim().toLowerCase()));
}

async function fetchExistingTechNames(
  apiBase: string,
  token: string,
): Promise<Set<string>> {
  const res = await fetch(`${apiBase}/technologies`);
  if (!res.ok) {
    throw new Error(`List technologies failed: ${res.status}`);
  }
  const data = (await res.json()) as { name: string }[];
  return new Set(data.map((t) => t.name.trim().toLowerCase()));
}

async function createTechnology(
  apiBase: string,
  token: string,
  seed: TechnologySeed,
): Promise<'created' | 'skipped' | 'error'> {
  const res = await fetch(`${apiBase}/admin/technologies`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: seed.name,
      iconKey: seed.iconKey,
      category: seed.category,
      image: seed.image,
    }),
  });
  if (res.status === 409) {
    return 'skipped';
  }
  if (!res.ok) {
    console.error(`  Technology "${seed.name}" failed:`, await res.text());
    return 'error';
  }
  return 'created';
}

function legacyImageFilenames(project: LegacyProject): string[] {
  const filenames: string[] = [];
  if (project.img_head?.trim()) {
    filenames.push(project.img_head.trim());
  }
  if (project.images?.trim()) {
    try {
      const parsed = JSON.parse(project.images) as unknown;
      if (Array.isArray(parsed)) {
        for (const name of parsed) {
          if (typeof name === 'string' && name.trim()) {
            const trimmed = name.trim();
            if (!filenames.includes(trimmed)) {
              filenames.push(trimmed);
            }
          }
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }
  return filenames;
}

async function downloadImage(filename: string): Promise<Buffer | null> {
  const url = LEGACY_IMG_BASE + filename;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`  Could not download ${url}: ${res.status}`);
      return null;
    }
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    console.warn(`  Download error for ${url}:`, err);
    return null;
  }
}

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

function uploadProjectImages(
  apiBase: string,
  token: string,
  buffers: { filename: string; data: Buffer }[],
): string[] {
  const urls: string[] = [];
  for (const { filename, data } of buffers) {
    if (data.length > MAX_IMAGE_BYTES) {
      console.warn(
        `  skip oversized image (${Math.round(data.length / 1024 / 1024)}MB): ${filename}`,
      );
      continue;
    }
    const tempDir = mkdtempSync(join(tmpdir(), 'qd-migrate-'));
    try {
      const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = join(tempDir, safeName);
      writeFileSync(filePath, data);
      const output = execFileSync(
        'curl',
        [
          '-s',
          '-X',
          'POST',
          `${apiBase}/admin/projects/upload-images`,
          '-H',
          `Authorization: Bearer ${token}`,
          '-F',
          `files=@${filePath}`,
        ],
        { encoding: 'utf8' },
      );
      const parsed = JSON.parse(output) as { urls?: string[] };
      if (parsed.urls?.length) {
        urls.push(...parsed.urls);
      }
    } catch (err) {
      console.warn(`  Image upload failed for ${filename}:`, err);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }
  return urls;
}

async function createProject(
  apiBase: string,
  token: string,
  payload: {
    title: string;
    description: string;
    url: string;
    featured: boolean;
    images: string[];
    technologyIds: string[];
  },
): Promise<'created' | 'skipped' | 'error'> {
  const res = await fetch(`${apiBase}/admin/projects`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    console.error(`  Project "${payload.title}" failed:`, await res.text());
    return 'error';
  }
  return 'created';
}

async function updateProject(
  apiBase: string,
  token: string,
  id: string,
  payload: {
    title: string;
    description: string;
    url: string;
    featured: boolean;
    images: string[];
    technologyIds: string[];
  },
): Promise<boolean> {
  const res = await fetch(`${apiBase}/admin/projects/${id}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    console.error(`  Update "${payload.title}" failed:`, await res.text());
    return false;
  }
  return true;
}

async function downloadLegacyImages(
  legacy: LegacyProject,
): Promise<{ filename: string; data: Buffer }[]> {
  const filenames = legacyImageFilenames(legacy);
  const buffers: { filename: string; data: Buffer }[] = [];
  for (const filename of filenames) {
    const data = await downloadImage(filename);
    if (data) {
      buffers.push({ filename, data });
    }
  }
  return buffers;
}

async function fixProjectImages(
  apiBase: string,
  token: string,
  legacyProjects: LegacyProject[],
): Promise<void> {
  const adminProjects = await fetchAllAdminProjects(apiBase, token);
  const legacyByTitle = new Map(
    legacyProjects
      .filter((p) => p.title?.trim())
      .map((p) => [p.title.trim().toLowerCase(), p]),
  );

  let updated = 0;
  let skipped = 0;
  let errors = 0;

  console.log('\nFixing project images...');
  for (const project of adminProjects) {
    if (project.images.length > 0) {
      skipped += 1;
      continue;
    }
    const legacy = legacyByTitle.get(project.title.trim().toLowerCase());
    if (!legacy) {
      skipped += 1;
      continue;
    }
    const buffers = await downloadLegacyImages(legacy);
    if (buffers.length === 0) {
      skipped += 1;
      continue;
    }
    const imageUrls = uploadProjectImages(apiBase, token, buffers);
    if (imageUrls.length === 0) {
      errors += 1;
      console.warn(`  failed images: ${project.title}`);
      continue;
    }
    const techIds =
      project.technologies?.map((t) => t._id) ??
      project.technologyIds ??
      [];
    const ok = await updateProject(apiBase, token, project._id, {
      title: project.title,
      description: project.description,
      url: project.url,
      featured: project.featured,
      images: imageUrls,
      technologyIds: techIds,
    });
    if (ok) {
      updated += 1;
      console.log(`  updated: ${project.title} (${imageUrls.length} images)`);
    } else {
      errors += 1;
    }
  }

  console.log(
    `\nImage fix: ${updated} updated, ${skipped} skipped, ${errors} errors`,
  );
}

async function main(): Promise<void> {
  const { apiBase, email, password, fixImages } = parseArgs();
  console.log(`API base: ${apiBase}`);

  const token = await login(apiBase, email, password);
  console.log('Authenticated.');

  const legacyRes = await fetch(LEGACY_PROJECTS_URL);
  if (!legacyRes.ok) {
    throw new Error(`Legacy fetch failed: ${legacyRes.status}`);
  }
  const legacyData = (await legacyRes.json()) as LegacyResponse;
  const legacyProjects = legacyData.content ?? [];

  if (fixImages) {
    await fixProjectImages(apiBase, token, legacyProjects);
    return;
  }

  const existingTech = await fetchExistingTechNames(apiBase, token);
  let techCreated = 0;
  let techSkipped = 0;
  let techErrors = 0;

  console.log('\nMigrating technologies...');
  for (const seed of TECHNOLOGY_SEEDS) {
    if (existingTech.has(seed.name.toLowerCase())) {
      techSkipped += 1;
      console.log(`  skip (exists): ${seed.name}`);
      continue;
    }
    const result = await createTechnology(apiBase, token, seed);
    if (result === 'created') {
      techCreated += 1;
      console.log(`  created: ${seed.name}`);
    } else if (result === 'skipped') {
      techSkipped += 1;
      console.log(`  skip (conflict): ${seed.name}`);
    } else {
      techErrors += 1;
    }
  }

  console.log(`\nLegacy projects found: ${legacyProjects.length}`);

  const existingTitles = await fetchExistingTitles(apiBase, token);
  let projCreated = 0;
  let projSkipped = 0;
  let projErrors = 0;

  console.log('\nMigrating projects...');
  for (const legacy of legacyProjects) {
    const title = legacy.title?.trim();
    if (!title) {
      projErrors += 1;
      console.warn('  skip: empty title');
      continue;
    }
    if (existingTitles.has(title.toLowerCase())) {
      projSkipped += 1;
      console.log(`  skip (exists): ${title}`);
      continue;
    }

    const filenames = legacyImageFilenames(legacy);
    const buffers: { filename: string; data: Buffer }[] = [];
    for (const filename of filenames) {
      const data = await downloadImage(filename);
      if (data) {
        buffers.push({ filename, data });
      }
    }
    const imageUrls = uploadProjectImages(apiBase, token, buffers);

    const description = legacy.description?.trim() || PLACEHOLDER_DESCRIPTION;
    const url = legacy.url?.trim() || FALLBACK_URL;
    const featured = legacy.allow === '1';

    const result = await createProject(apiBase, token, {
      title,
      description,
      url,
      featured,
      images: imageUrls,
      technologyIds: [],
    });

    if (result === 'created') {
      projCreated += 1;
      existingTitles.add(title.toLowerCase());
      console.log(`  created: ${title} (${imageUrls.length} images)`);
    } else {
      projErrors += 1;
    }
  }

  console.log('\n--- Summary ---');
  console.log(
    `Technologies: ${techCreated} created, ${techSkipped} skipped, ${techErrors} errors`,
  );
  console.log(
    `Projects: ${projCreated} created, ${projSkipped} skipped, ${projErrors} errors`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
