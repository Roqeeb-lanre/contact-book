import { useEffect, useState } from 'react';
import { getContacts } from '../api/contacts';

// The groups this user already uses, most used first, so the form can suggest them
export default function useMyGroups() {
  const [groups, setGroups] = useState([]);
  useEffect(() => {
    let cancelled = false;
    getContacts()
      .then((contacts) => {
        const counts = {};
        contacts.forEach((c) => (c.groups || []).forEach((g) => { counts[g] = (counts[g] || 0) + 1; }));
        if (!cancelled) setGroups(Object.keys(counts).sort((a, b) => counts[b] - counts[a]));
      })
      .catch(() => {}); // suggestions are optional; the form works without them
    return () => { cancelled = true; };
  }, []);
  return groups;
}
