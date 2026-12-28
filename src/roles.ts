export type RoleId = 'artist' | 'cover' | 'editor' | 'a&r' | 'mod' | 'admin';

export type RoleGrant = {
  id?: string;
  role: RoleId;
  labelId?: string | null;
  labelName?: string;
  labelSlug?: string;
  labelKind?: string;
};

export type RoleOption = {
  id: RoleId;
  label: string;
  kind: 'creator' | 'staff';
  hint: string;
};

export const STAFF_ROLES: RoleId[] = ['a&r', 'mod', 'admin'];

export const ROLE_LABEL: Record<RoleId, string> = {
  artist: 'Artist',
  cover: 'Cover artist',
  editor: 'Editor',
  'a&r': 'A&R',
  mod: 'Mod',
  admin: 'Admin',
};

export const rolesOf = (user: any): RoleGrant[] => (Array.isArray(user?.roles) ? user.roles : []);

/** Staff of any label (admin, mod or A&R) can open the desk and the A&R queue. */
export const isStaff = (user: any) =>
  user?.role === 'admin' || rolesOf(user).some((grant) => STAFF_ROLES.includes(grant.role));

/** Staff on Cyntron Records itself see every label; legacy `role = 'admin'` counts as Cyntron admin. */
export const isCyntronStaff = (user: any) =>
  user?.role === 'admin' ||
  rolesOf(user).some((grant) => STAFF_ROLES.includes(grant.role) && grant.labelSlug === 'cyntron');

/** Short line for the header: the strongest role the account holds. */
export const roleSummary = (user: any) => {
  if (!user) return '';
  const staff = rolesOf(user).filter((grant) => STAFF_ROLES.includes(grant.role));
  const strongest = staff.find((grant) => grant.role === 'admin') || staff[0];
  if (user.role === 'admin' && !staff.some((grant) => grant.role === 'admin' && grant.labelSlug === 'cyntron')) {
    return 'Cyntron admin';
  }
  if (strongest) return `${ROLE_LABEL[strongest.role]}${strongest.labelName ? ` · ${strongest.labelName}` : ''}`;
  const creator = rolesOf(user)[0];
  if (creator) return ROLE_LABEL[creator.role] || creator.role;
  return ROLE_LABEL[user.role as RoleId] || user.role || 'Artist';
};
