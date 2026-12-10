import { useEffect, useState } from 'react';
import { getContacts } from '../api/contacts';

// The user's contacts and the groups they use (most used first).
// The form uses them to suggest groups and to warn about duplicates.
export function useMyContacts() {
  const [state, setState] = useState({ contacts: [], groups: [] });
  useEffect(() => {
    let cancelled = false;
    getContacts()
      .then((contacts) => {
        const counts = {};
        contacts.forEach((c) => (c.groups || []).forEach((g) => { counts[g] = (counts[g] || 0) + 1; }));
        if (!cancelled) setState({ contacts, groups: Object.keys(counts).sort((a, b) => counts[b] - counts[a]) });
      })
      .catch(() => {}); // optional extras; the form works without them
    return () => { cancelled = true; };
  }, []);
  return state;
}

export default function useMyGroups() {
  return useMyContacts().groups;
}
