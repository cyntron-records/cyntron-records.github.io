import {
  Building2, Clapperboard, Globe2, LayoutGrid, Link2, Mail, Megaphone, Music, Package, Palette, Radio, Repeat2, Shield, Sparkles, Truck, Upload, UserPlus, Users, Video, Wrench,
  type LucideIcon,
} from 'lucide-react';
import { LABELS } from './labelsHub';

export type NavItem = {
  /** Stable key for this entry. */
  id: string;
  label: string;
  /** One short line shown under the label in the menu. */
  hint: string;
  icon: LucideIcon;
  /** Hash path inside the site, without the leading '#/' (for example 'releases' or 'manage/all/distribution'). Leave out for a static page (use `href`). */
  tab?: string;
  /** Static page on this site, relative to the site root (for example `cyntrolvs/`). */
  href?: string;
  /** Key that marks the current page. Defaults to `tab`. */
  activeKey?: string;
  /** Tool in another project: opens in a new tab. */
  external?: boolean;
  /** Only shown to label staff. */
  staff?: boolean;
  /** Small heading above this item. Starts a new section in the menu. */
  divider?: string;
};

export type NavGroup = { id: string; label: string; items: NavItem[] };
export type NavSection = { heading?: string; items: NavItem[] };

/* Tools that live in other projects (outside this site). When Softmap gives a public URL,
   add one line here; it shows under Tools > More tools in both the desktop menu and the phone
   menu. Do not add a tool before its page is live. Static pages on this site (for example
   smart-links/ and demo-digest/) go in the Tools group in NAV_GROUPS instead.

   Example:
     { id: 'other-tool', label: 'Other tool', hint: 'One short line', icon: Globe2, href: 'https://example.com', external: true },
*/
export const EXTERNAL_TOOLS: NavItem[] = [];

/* One menu entry for each label's distribution page, built from the same label list as the
   Labels hub (`src/labelsHub.ts`), so a label is added or renamed in one place. */
const labelDistributionItems = (): NavItem[] =>
  LABELS.flatMap((label) => {
    const link = label.links.find((entry) => entry.type === 'distribution');
    const slug = link?.url.match(/^#\/manage\/([^/]+)\/distribution$/)?.[1];
    if (!slug) return [];
    return [{
      id: `dist-${slug}`,
      label: label.name,
      hint: 'Distribution page',
      icon: Truck,
      tab: `manage/${slug}/distribution`,
      activeKey: `distro:${slug}`,
    }];
  });

const labelItems = labelDistributionItems();
if (labelItems.length) labelItems[0] = { ...labelItems[0], divider: 'Distribution pages' };

/* The one list behind the desktop nav and the phone menu. Staff-only entries are hidden from
   visitors. Every `tab` is a real page in App.tsx; every `href` is a real static page in the
   site build. No "coming soon" entries. */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'releases',
    label: 'Releases',
    items: [
      { id: 'releases', label: 'Releases', hint: 'Latest drops and catalog', icon: Music, tab: 'releases' },
      { id: 'artists', label: 'Artists', hint: 'Roster and artist pages', icon: Users, tab: 'artists' },
      { id: 'submit', label: 'Demo Drop', hint: 'Send a demo and track it', icon: Upload, tab: 'submit' },
    ],
  },
  {
    id: 'labels',
    label: 'Labels',
    items: [
      { id: 'labels-hub', label: 'Labels hub', hint: 'All nine labels and their links', icon: LayoutGrid, tab: 'labels' },
      { id: 'join', label: 'Join a label', hint: 'Apply to release with a Cyntron label', icon: UserPlus, tab: 'join' },
      {
        id: 'labels-overview', label: 'All labels overview', hint: 'Distribution status for every label',
        icon: Globe2, tab: 'manage/all/distribution', activeKey: 'distribution', staff: true, divider: 'Overview',
      },
      ...labelItems,
    ],
  },
  {
    id: 'ops',
    label: 'Label ops',
    items: [
      {
        id: 'ops-desk', label: 'Label ops desk', hint: 'Releases, roster, distribution and team',
        icon: Building2, tab: 'manage', activeKey: 'ops', staff: true,
      },
      {
        id: 'ops-distribution', label: 'Distribution views', hint: 'Every label and the all-labels overview',
        icon: Truck, tab: 'manage/all/distribution', activeKey: 'distribution', staff: true,
      },
      { id: 'ops-admin', label: 'A&R desk', hint: 'Demo queue and review', icon: Shield, tab: 'admin', staff: true },
      { id: 'ops-smart-links-pro', label: 'Smart Links Pro', hint: 'Pro requests from the site', icon: Link2, tab: 'smart-link-orders', staff: true },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    items: [
      { id: 'soundlab', label: 'Sound Lab', hint: 'Synth and frequency lab', icon: Radio, tab: 'soundlab', divider: 'Create' },
      { id: 'cyntrolvs', label: 'CyntrolVS', hint: 'Visualizer editor for Windows', icon: Clapperboard, href: 'cyntrolvs/' },
      { id: 'topo', label: 'Topo Video Generator', hint: 'Contour-map videos in the browser', icon: Video, href: 'topo-video-generator.html' },
      { id: 'cover-studio', label: 'Cover Studio', hint: 'Cover art creator', icon: Palette, href: 'cover-studio/' },
      { id: 'cover-studio-premium', label: 'Cover Studio Premium', hint: 'Paid cover art packages', icon: Sparkles, tab: 'cover-premium' },
      { id: 'promo-loop', label: 'Promo Loop', hint: 'Vertical and square promo clips', icon: Repeat2, href: 'promo-loop.html' },
      { id: 'smart-links', label: 'Smart Links', hint: 'One link to every music platform', icon: Link2, href: 'smart-links/' },
      { id: 'promo-bundles', label: 'Promo Bundles', hint: 'Paid release promo packages', icon: Package, tab: 'promo' },
      { id: 'label-services', label: 'Label Services', hint: 'Hands-on label work for artists', icon: Wrench, tab: 'services' },
      { id: 'demo-digest', label: 'Demo Digest', hint: 'Monday demo summary', icon: Mail, href: 'demo-digest/' },
      {
        id: 'tools-outnow', label: 'Out Now', hint: 'Daily release poster and captions',
        icon: Megaphone, tab: 'outnow', staff: true, divider: 'Label desk',
      },
      {
        id: 'tools-distribution', label: 'Distribution views', hint: 'Every label and the all-labels overview',
        icon: Truck, tab: 'manage/all/distribution', activeKey: 'distribution', staff: true,
      },
      { id: 'tools-admin', label: 'A&R desk', hint: 'Demo queue and review', icon: Shield, tab: 'admin', staff: true },
      { id: 'tools-smart-links-pro', label: 'Smart Links Pro', hint: 'Pro requests from the site', icon: Link2, tab: 'smart-link-orders', staff: true },
      ...EXTERNAL_TOOLS,
    ],
  },
];

/** Keys that mark the current page in the menus. A label distribution page marks its label
    entry and every general distribution entry. */
export const activeKeysFor = (tab: string, section = '', sub = ''): string[] => {
  if (tab === 'manage') {
    if (section !== 'distribution') return ['ops'];
    return sub && sub !== 'all' ? ['distribution', `distro:${sub}`] : ['distribution'];
  }
  return [tab];
};

export const isNavItemActive = (item: NavItem, activeKeys: string[] | string) => {
  if (!item.tab) return false;
  const key = item.activeKey ?? item.tab;
  return Array.isArray(activeKeys) ? activeKeys.includes(key) : key === activeKeys;
};

/** Visible menu sections for a group: staff entries are dropped for visitors. External
    tools get the "More tools" heading in the Tools menu. */
export const sectionsForGroup = (group: NavGroup, staff: boolean): NavSection[] => {
  const sections: NavSection[] = [];
  for (const item of group.items) {
    if (item.staff && !staff) continue;
    const heading = item.external && group.id === 'tools' ? 'More tools' : item.divider;
    const last = sections[sections.length - 1];
    if (!last || (heading && heading !== last.heading)) sections.push({ heading, items: [item] });
    else last.items.push(item);
  }
  return sections;
};
