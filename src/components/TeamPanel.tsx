import React, { useMemo, useState } from 'react';
import { Plus, Trash2, UserCog } from 'lucide-react';
import { api } from '../api';
import { ROLE_LABEL, type RoleId, type RoleOption } from '../roles';

export type TeamMember = {
  id: string; userId: string; name: string; email: string; role: RoleId;
  labelId: string | null; labelName: string; labelSlug: string; createdAt: string;
};
export type TeamLabel = { id: string; name: string; accent: string; canAdmin: boolean };

type Props = {
  team: TeamMember[];
  labels: TeamLabel[];
  roles: RoleOption[];
  cyntronAdmin: boolean;
  scopeId: string;
  busy: boolean;
  run: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
};

const isStaffRole = (value: RoleId) => value === 'a&r' || value === 'mod' || value === 'admin';

export const TeamPanel: React.FC<Props> = ({ team, labels, roles, cyntronAdmin, scopeId, busy, run }) => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<RoleId>('a&r');
  const [labelId, setLabelId] = useState('');

  const adminLabels = useMemo(() => labels.filter((label) => label.canAdmin), [labels]);
  const rows = scopeId === 'all' ? team : team.filter((member) => member.labelId === scopeId);
  const accentOf = (id: string | null) => labels.find((label) => label.id === id)?.accent || 'var(--line-strong)';
  const canGiveGlobal = (value: RoleId) => cyntronAdmin && !isStaffRole(value);

  const openForm = () => {
    setEmail('');
    setRole('a&r');
    setLabelId(scopeId !== 'all' ? scopeId : adminLabels[0]?.id || '');
    setOpen(true);
  };

  const changeRole = (value: RoleId) => {
    setRole(value);
    if (isStaffRole(value) && !labelId) setLabelId(scopeId !== 'all' ? scopeId : adminLabels[0]?.id || '');
    if (!isStaffRole(value) && cyntronAdmin) setLabelId('');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const saved = await run(
      () => api('/api/team', { method: 'POST', body: { email, role, labelId: labelId || null } }),
      'Role added.',
    );
    if (saved) setOpen(false);
  };

  const remove = (member: TeamMember) => {
    const where = member.labelName ? ` (${member.labelName})` : ' (all labels)';
    if (!window.confirm(`Remove the ${ROLE_LABEL[member.role] || member.role} role from ${member.name}${where}?`)) return;
    void run(() => api(`/api/team/${member.id}`, { method: 'DELETE' }), 'Role removed.');
  };

  return (
    <div className="ops-panel">
      <div className="ops-panel__head">
        <p className="ops-panel__title">
          <UserCog aria-hidden="true" /> Team &amp; roles
        </p>
        <div className="ops-panel__tools">
          {adminLabels.length > 0 && !open && (
            <button type="button" className="btn btn--accent" onClick={openForm}>
              <Plus aria-hidden="true" /> Add role
            </button>
          )}
        </div>
      </div>
      <div className="ops-panel__body">
        {rows.length === 0 && !open && (
          <p className="ops-empty">No roles on this page yet. Add a role by the email the account registered with.</p>
        )}
        {rows.map((member) => (
          <div className="ops-row ops-row--team" key={member.id}>
            <span className="ops-mono" style={{ background: accentOf(member.labelId) }} aria-hidden="true">
              {member.name.charAt(0).toUpperCase()}
            </span>
            <div className="ops-row__main">
              <p className="ops-row__title">{member.name}</p>
              <p className="ops-row__meta">{member.email}</p>
            </div>
            <span className="chip">{ROLE_LABEL[member.role] || member.role}</span>
            <span className="ops-cell">{member.labelName || 'All labels'}</span>
            <button
              type="button"
              className="icon-btn ops-row__del"
              onClick={() => remove(member)}
              disabled={busy || (!member.labelId && !cyntronAdmin)}
              aria-label={`Remove the ${member.role} role from ${member.name}`}
              title="Remove role"
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        ))}

        {open && (
          <form className="ops-form" onSubmit={submit}>
            <div className="field">
              <label className="label" htmlFor="team-email">Account email</label>
              <input
                id="team-email"
                type="email"
                className="input"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@domain.com"
                required
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="team-role">Role</label>
              <select
                id="team-role"
                className="input"
                value={role}
                onChange={(event) => changeRole(event.target.value as RoleId)}
              >
                {roles.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label} — {option.kind === 'staff' ? 'staff' : 'creator'}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="team-label">Label</label>
              <select
                id="team-label"
                className="input"
                value={labelId}
                onChange={(event) => setLabelId(event.target.value)}
                required={isStaffRole(role) || !canGiveGlobal(role)}
              >
                {canGiveGlobal(role) && <option value="">All labels (site-wide)</option>}
                {adminLabels.map((label) => (
                  <option key={label.id} value={label.id}>{label.name}</option>
                ))}
              </select>
            </div>
            <div className="ops-form__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn--solid" disabled={busy}>
                {busy ? 'Saving…' : 'Add role'}
              </button>
            </div>
          </form>
        )}

        <details className="ops-roles">
          <summary>What can each role do?</summary>
          <ul>
            {roles.map((option) => (
              <li key={option.id}>
                <strong>{option.label}</strong> — {option.hint}
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
};
