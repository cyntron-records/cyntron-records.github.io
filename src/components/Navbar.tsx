import React, { useEffect, useRef, useState } from 'react';
import {
  Building2, ChevronDown, ExternalLink, Home, LogOut, Menu, Upload, User as UserIcon, X,
} from 'lucide-react';
import { isStaff, roleSummary } from '../roles';
import { activeKeysFor, isNavItemActive, NAV_GROUPS, sectionsForGroup, type NavItem } from '../nav';

interface NavbarProps {
  currentTab: string;
  currentSection?: string;
  currentSub?: string;
  setCurrentTab: (tab: string) => void;
  user: any;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab, currentSection = '', currentSub = '', setCurrentTab, user, onOpenAuth, onLogout,
}) => {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetGroup, setSheetGroup] = useState<string | null>(null);
  const [stuck, setStuck] = useState(false);

  const sentinel = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<{ groupId: string; edge: 'first' | 'last' } | null>(null);

  const staff = isStaff(user);
  const activeKeys = activeKeysFor(currentTab, currentSection, currentSub);
  const groups = NAV_GROUPS
    .map((group) => ({ group, sections: sectionsForGroup(group, staff) }))
    .filter((entry) => entry.sections.length > 0);
  const itemActive = (item: NavItem) => isNavItemActive(item, activeKeys);
  const initial = user?.name?.[0]?.toUpperCase() || 'U';

  const closeAll = () => {
    setOpenGroup(null);
    setAccountOpen(false);
    setSheetOpen(false);
  };

  const go = (tab: string) => {
    closeAll();
    setCurrentTab(tab);
  };

  const toggleGroup = (id: string) => {
    setOpenGroup((current) => (current === id ? null : id));
    setAccountOpen(false);
    setSheetOpen(false);
  };

  const toggleAccount = () => {
    setAccountOpen((value) => !value);
    setOpenGroup(null);
    setSheetOpen(false);
  };

  const toggleSheet = () => {
    if (!sheetOpen) {
      const activeGroup = groups.find((entry) => entry.sections.some((section) => section.items.some(itemActive)));
      setSheetGroup(activeGroup?.group.id ?? groups[0]?.group.id ?? null);
    }
    setSheetOpen(!sheetOpen);
    setOpenGroup(null);
    setAccountOpen(false);
  };

  const handleLogout = () => {
    closeAll();
    onLogout();
  };

  // Sticky header shadow once the page scrolls past the sentinel.
  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), { threshold: 0 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Close every menu when the page changes.
  useEffect(() => {
    setOpenGroup(null);
    setAccountOpen(false);
    setSheetOpen(false);
  }, [currentTab, currentSection, currentSub]);

  // ArrowDown / ArrowUp on a trigger opens the menu and moves focus into it.
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending || openGroup !== pending.groupId) return;
    pendingFocus.current = null;
    const nodes = Array.from(menuRefs.current[pending.groupId]?.querySelectorAll<HTMLElement>('button, a') ?? []);
    (pending.edge === 'first' ? nodes[0] : nodes[nodes.length - 1])?.focus();
  }, [openGroup]);

  // Escape closes the open menu and returns focus to its trigger.
  useEffect(() => {
    if (!openGroup && !accountOpen && !sheetOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (openGroup) {
        const id = openGroup;
        setOpenGroup(null);
        triggerRefs.current[id]?.focus();
      } else if (accountOpen) {
        setAccountOpen(false);
        accountTriggerRef.current?.focus();
      } else if (sheetOpen) {
        setSheetOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openGroup, accountOpen, sheetOpen]);

  // A click outside the open menu closes it.
  useEffect(() => {
    if (!openGroup && !accountOpen && !sheetOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('.nav-group, .nav-sheet, .menu-btn')) return;
      setOpenGroup(null);
      setAccountOpen(false);
      setSheetOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [openGroup, accountOpen, sheetOpen]);

  // The phone sheet is only for the compact layout.
  useEffect(() => {
    const media = window.matchMedia('(max-width: 980px)');
    const onChange = () => {
      if (!media.matches) setSheetOpen(false);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, groupId: string) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const edge = event.key === 'ArrowDown' ? 'first' : 'last';
    if (openGroup === groupId) {
      const nodes = Array.from(menuRefs.current[groupId]?.querySelectorAll<HTMLElement>('button, a') ?? []);
      (edge === 'first' ? nodes[0] : nodes[nodes.length - 1])?.focus();
    } else {
      pendingFocus.current = { groupId, edge };
      setOpenGroup(groupId);
      setAccountOpen(false);
    }
  };

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button, a'));
    if (!nodes.length) return;
    const current = nodes.indexOf(document.activeElement as HTMLElement);
    let next = current;
    if (event.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % nodes.length;
    if (event.key === 'ArrowUp') next = current <= 0 ? nodes.length - 1 : current - 1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = nodes.length - 1;
    event.preventDefault();
    nodes[next]?.focus();
  };

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const active = itemActive(item);
    const className = `nav-menu__item${active ? ' is-active' : ''}`;
    const content = (
      <>
        <span className="nav-menu__icon" aria-hidden="true"><Icon /></span>
        <span className="nav-menu__text">
          <span className="nav-menu__title">
            {active && <span className="nav-menu__mark" aria-hidden="true" />}
            {item.label}
          </span>
          <span className="nav-menu__hint">{item.hint}</span>
        </span>
        {item.external && <ExternalLink className="nav-menu__ext" aria-hidden="true" />}
      </>
    );
    if (item.tab) {
      return (
        <button
          key={item.id}
          type="button"
          className={className}
          aria-current={active ? 'page' : undefined}
          onClick={() => go(item.tab as string)}
        >
          {content}
        </button>
      );
    }
    return (
      <a
        key={item.id}
        href={item.href}
        className={className}
        aria-current={active ? 'page' : undefined}
        {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={closeAll}
      >
        {content}
      </a>
    );
  };

  const accountItems: NavItem[] = staff
    ? [
        {
          id: 'account-ops', label: 'Label ops desk', hint: 'Releases, roster, distribution and team',
          icon: Building2, tab: 'manage', activeKey: 'ops',
        },
      ]
    : [
        { id: 'account-submit', label: 'My submissions', hint: 'Send a demo and track it', icon: Upload, tab: 'submit' },
      ];

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="nav-sentinel" />
      <header className={`site-header${stuck ? ' is-stuck' : ''}`}>
        <div className="wrap nav">
          <button
            onClick={() => go('home')}
            className="brand"
            aria-label="Cyntron Records, home"
            aria-current={currentTab === 'home' ? 'page' : undefined}
          >
            <img className="brand__mark" src="/logo.png" alt="" width="32" height="32" />
            <span className="brand__word">
              Cyntron<b>.</b>
            </span>
          </button>

          <nav className="nav__links" aria-label="Main">
            {groups.map(({ group, sections }) => {
              const isOpen = openGroup === group.id;
              const active = sections.some((section) => section.items.some(itemActive));
              return (
                <div
                  key={group.id}
                  className={`nav-group${isOpen ? ' is-open' : ''}`}
                  onBlur={(event) => {
                    const next = event.relatedTarget as Node | null;
                    if (isOpen && next && !event.currentTarget.contains(next)) setOpenGroup(null);
                  }}
                >
                  <button
                    ref={(el) => { triggerRefs.current[group.id] = el; }}
                    type="button"
                    className={`nav-link nav-trigger${active ? ' nav-link--active' : ''}`}
                    aria-expanded={isOpen}
                    aria-controls={`nav-menu-${group.id}`}
                    onClick={() => toggleGroup(group.id)}
                    onKeyDown={(event) => onTriggerKeyDown(event, group.id)}
                  >
                    {group.label}
                    <ChevronDown className="nav-caret" aria-hidden="true" />
                  </button>
                  <div
                    className="nav-menu"
                    id={`nav-menu-${group.id}`}
                    ref={(el) => { menuRefs.current[group.id] = el; }}
                    hidden={!isOpen}
                    onKeyDown={onMenuKeyDown}
                  >
                    {sections.map((section, index) => (
                      <React.Fragment key={`${group.id}-${section.heading ?? index}`}>
                        {section.heading && <p className="nav-menu__section">{section.heading}</p>}
                        {section.items.map(renderItem)}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="nav__actions">
            {user ? (
              <>
                {!staff && (
                  <button onClick={() => go('submit')} className="btn btn--accent btn--sm nav__cta">
                    <Upload aria-hidden="true" /> My submissions
                  </button>
                )}
                <div
                  className={`nav-group account-group${accountOpen ? ' is-open' : ''}`}
                  onBlur={(event) => {
                    const next = event.relatedTarget as Node | null;
                    if (accountOpen && next && !event.currentTarget.contains(next)) setAccountOpen(false);
                  }}
                >
                  <button
                    ref={accountTriggerRef}
                    type="button"
                    className="user user__btn"
                    aria-expanded={accountOpen}
                    aria-controls="account-menu"
                    aria-label={`Account menu for ${user.name || 'your account'}`}
                    onClick={toggleAccount}
                  >
                    <span className="user__mark" aria-hidden="true">{initial}</span>
                    <span className="user__name" aria-hidden="true">
                      {user.name}
                      <small>{roleSummary(user)}</small>
                    </span>
                    <ChevronDown className="nav-caret" aria-hidden="true" />
                  </button>
                  <div
                    className="nav-menu nav-menu--account"
                    id="account-menu"
                    ref={accountMenuRef}
                    hidden={!accountOpen}
                    onKeyDown={onMenuKeyDown}
                  >
                    <div className="nav-menu__who">
                      <b>{user.name || 'Account'}</b>
                      <small>{roleSummary(user)}</small>
                    </div>
                    {accountItems.map(renderItem)}
                    <div className="nav-menu__sep" aria-hidden="true" />
                    <button type="button" className="nav-menu__item" onClick={handleLogout}>
                      <span className="nav-menu__icon" aria-hidden="true"><LogOut /></span>
                      <span className="nav-menu__text"><span className="nav-menu__title">Log out</span></span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <button onClick={onOpenAuth} className="btn btn--ghost btn--sm btn--login">
                  <UserIcon aria-hidden="true" /> Sign in
                </button>
                <button onClick={() => go('submit')} className="btn btn--accent btn--sm nav__cta">
                  Send demo
                </button>
              </>
            )}

            <button
              ref={menuBtnRef}
              type="button"
              className="icon-btn menu-btn"
              onClick={toggleSheet}
              aria-label={sheetOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={sheetOpen}
              aria-controls="site-menu"
            >
              {sheetOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>

        {sheetOpen && (
          <div className="nav-sheet" id="site-menu">
            <button
              type="button"
              className={`nav-menu__item${currentTab === 'home' ? ' is-active' : ''}`}
              aria-current={currentTab === 'home' ? 'page' : undefined}
              onClick={() => go('home')}
            >
              <span className="nav-menu__icon" aria-hidden="true"><Home /></span>
              <span className="nav-menu__text">
                <span className="nav-menu__title">
                  {currentTab === 'home' && <span className="nav-menu__mark" aria-hidden="true" />}
                  Home
                </span>
              </span>
            </button>

            {groups.map(({ group, sections }) => {
              const isOpen = sheetGroup === group.id;
              const groupActive = sections.some((section) => section.items.some(itemActive));
              return (
                <div className={`nav-sheet__group${isOpen ? ' is-open' : ''}`} key={group.id} role="group" aria-label={group.label}>
                  <button
                    type="button"
                    className={`nav-sheet__toggle${groupActive ? ' is-active' : ''}`}
                    aria-expanded={isOpen}
                    aria-controls={`sheet-group-${group.id}`}
                    onClick={() => setSheetGroup(isOpen ? null : group.id)}
                  >
                    <span>{group.label}</span>
                    {groupActive && <span className="nav-sheet__dot" aria-hidden="true" />}
                    <ChevronDown className="nav-caret" aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div className="nav-sheet__panel" id={`sheet-group-${group.id}`}>
                      {sections.map((section, index) => (
                        <React.Fragment key={`${group.id}-${section.heading ?? index}`}>
                          {section.heading && <p className="nav-sheet__sub">{section.heading}</p>}
                          {section.items.map(renderItem)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="nav-sheet__foot">
              {user ? (
                <>
                  <div className="nav-sheet__who">
                    <span className="user__mark" aria-hidden="true">{initial}</span>
                    <span>
                      <b>{user.name || 'Account'}</b>
                      <small>{roleSummary(user)}</small>
                    </span>
                  </div>
                  <button type="button" className="btn btn--ghost" onClick={handleLogout}>
                    <LogOut aria-hidden="true" /> Log out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn--solid"
                  onClick={() => { setSheetOpen(false); onOpenAuth(); }}
                >
                  <UserIcon aria-hidden="true" /> Sign in
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
};
