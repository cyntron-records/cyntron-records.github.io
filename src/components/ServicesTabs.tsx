import React from 'react';

// Sub-tab bar shared by the Services pages. Routes stay the same as before: #/services is
// Label services (old deep link), #/services/paid is the new Paid services overview.
const TABS = [
  { id: 'paid', label: 'Paid services', href: '#/services/paid' },
  { id: 'label', label: 'Label services', href: '#/services' },
  { id: 'promo', label: 'Promo bundles', href: '#/promo' },
  { id: 'cover', label: 'Cover Studio Premium', href: '#/cover-premium' },
  { id: 'smart', label: 'Smart Links Pro', href: 'smart-links/pro/' },
];

export const ServicesTabs: React.FC<{ active: string }> = ({ active }) => (
  <nav className="svc-tabs" aria-label="Services">
    {TABS.map((tab) => (
      <a
        key={tab.id}
        href={tab.href}
        className={`svc-tab${tab.id === active ? ' is-active' : ''}`}
        aria-current={tab.id === active ? 'page' : undefined}
      >
        {tab.label}
      </a>
    ))}
  </nav>
);
