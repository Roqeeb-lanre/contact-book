import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import { BarChart, BarList } from '../components/Charts';
import { ChartIcon, CheckIcon, HistoryIcon, RepeatIcon, UsersIcon } from '../components/Icons';
import { getInsights, parseError } from '../api/contacts';
import { agoLabel } from '../utils/dates';

const MISSING = [
  { key: 'email', label: 'Email', search: 'no email' },
  { key: 'photo', label: 'Photo', search: 'no photo' },
  { key: 'address', label: 'Address', search: 'no address' },
  { key: 'birthday', label: 'Birthday', search: 'no birthday' },
  { key: 'groups', label: 'Group', search: 'no group' },
  { key: 'notes', label: 'Notes', search: 'no notes' },
];
const TYPE_NAMES = { call: 'Calls', message: 'Messages', meeting: 'Meetings', email: 'Emails', note: 'Notes' };

// Contact analytics dashboard
export default function Insights() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getInsights().then(setData).catch((err) => setError(parseError(err).message));
  }, []);

  if (!data) return error ? <p className="alert">{error}</p> : <p className="cell-muted center">Crunching your numbers…</p>;

  const t = data.totals;
  const search = (q) => navigate(`/contacts?q=${encodeURIComponent(q)}`);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const change = t.addedThisMonth - t.addedLastMonth;
  const monthFull = (m) => `${new Date(`${m.key}-01T00:00:00Z`).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })}`;

  if (!t.contacts) {
    return (
      <>
        <PageHeader title="Insights" subtitle="Numbers about your contact book." />
        <section className="panel empty">
          <span className="empty-icon"><ChartIcon size={26} /></span>
          <h2>No contacts yet</h2>
          <p>Add or import contacts and your insights appear here.</p>
          <Link to="/contacts/import" className="btn btn-primary">Import contacts</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Insights" subtitle="How your contact book is growing, who you keep in touch with, and what's missing." />

      <section className="stats stats-4" aria-label="Key numbers">
        <div className="stat">
          <span className="stat-icon stat-blue"><UsersIcon size={20} /></span>
          <div>
            <p className="stat-label">Total contacts</p>
            <p className="stat-value">{t.contacts}</p>
            <p className="stat-sub">{t.addedThisMonth} added this month{change !== 0 && t.addedLastMonth + t.addedThisMonth > 0 ? ` (${change > 0 ? '+' : ''}${change} vs last month)` : ''}</p>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon stat-green"><HistoryIcon size={20} /></span>
          <div>
            <p className="stat-label">Contacted in 30 days</p>
            <p className="stat-value">{t.contactedLast30}</p>
            <p className="stat-sub">{pct(t.contactedLast30, t.contacts)}% of your contacts · {t.neverContacted} never logged</p>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon stat-amber"><CheckIcon size={20} /></span>
          <div>
            <p className="stat-label">Profile completeness</p>
            <p className="stat-value">{t.completeness}%</p>
            <div className="meter" role="meter" aria-valuenow={t.completeness} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completeness"><span style={{ width: `${t.completeness}%` }} /></div>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon stat-rose"><RepeatIcon size={20} /></span>
          <div>
            <p className="stat-label">Keep-in-touch plans on track</p>
            <p className="stat-value">{t.followUpPlans ? `${t.followUpOnTrack} of ${t.followUpPlans}` : '0'}</p>
            <p className="stat-sub">{t.followUpPlans ? `${pct(t.followUpOnTrack, t.followUpPlans)}% contacted on time` : 'Set a plan on any contact'}</p>
          </div>
        </div>
      </section>

      <div className="insights-grid">
        <section className="panel chart-panel half">
          <h2 className="panel-title">Contacts added per month</h2>
          <p className="cell-muted small">Last 12 months</p>
          <BarChart label="Contacts added per month, last 12 months" unit={['contact', 'contacts']}
            data={data.addedByMonth.map((m) => ({ ...m, full: monthFull(m) }))} />
        </section>

        <section className="panel chart-panel half">
          <h2 className="panel-title">Calls, messages and meetings logged per month</h2>
          <p className="cell-muted small">{t.interactions} in your relationship history · {t.interactionsThisMonth} this month</p>
          <BarChart label="Interactions logged per month, last 12 months" unit={['interaction', 'interactions']}
            data={data.interactionsByMonth.map((m) => ({ ...m, full: monthFull(m) }))} />
        </section>

        <section className="panel chart-panel">
          <h2 className="panel-title">Groups</h2>
          <p className="cell-muted small">{data.ungrouped} not in any group</p>
          <BarList data={data.groups} total={t.contacts} empty="No groups yet." onPick={(d) => search(d.name)} />
        </section>

        <section className="panel chart-panel">
          <h2 className="panel-title">Where they live</h2>
          <p className="cell-muted small">From saved addresses · {data.noLocation} without one</p>
          <BarList data={data.locations} total={t.contacts} empty="No addresses saved yet." onPick={(d) => search(`in ${d.name}`)} />
        </section>

        <section className="panel chart-panel">
          <h2 className="panel-title">Mobile networks</h2>
          <p className="cell-muted small">From the number's prefix</p>
          <BarList data={data.networks} total={t.contacts}
            onPick={(d) => ['MTN', 'Glo', 'Airtel', '9mobile'].includes(d.name) && search(d.name.toLowerCase())} />
        </section>

        <section className="panel chart-panel half">
          <h2 className="panel-title">Birthdays by month</h2>
          <p className="cell-muted small">{t.contacts - data.missing.birthday} contacts have a birthday saved</p>
          <BarChart label="Birthdays by month" unit={['birthday', 'birthdays']}
            data={data.birthdaysByMonth.map((m) => ({ ...m, full: new Date(Date.UTC(2000, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m.label), 1)).toLocaleDateString(undefined, { month: 'long', timeZone: 'UTC' }) }))} />
        </section>

        <section className="panel chart-panel half">
          <h2 className="panel-title">Most contacted</h2>
          <p className="cell-muted small">Last 90 days</p>
          {data.mostContacted.length === 0 ? (
            <p className="cell-muted small">Log calls and messages on a contact's page to see who you talk to most.</p>
          ) : (
            <ol className="top-list">
              {data.mostContacted.map((c) => (
                <li key={c.contactId}>
                  <Link to={`/contacts/${c.contactId}`} className="cell-name">
                    <Avatar name={c.name} photo={c.photo} size="sm" />
                    <span className="cell-name-text">
                      <span>{c.name}</span>
                      <span className="cell-muted small">{c.count} {c.count === 1 ? 'time' : 'times'} · last {agoLabel(c.lastContactedAt).toLowerCase()}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="panel chart-panel half">
          <h2 className="panel-title">Missing details</h2>
          <p className="cell-muted small">Click to see who's missing it</p>
          <BarList
            data={MISSING.map((m) => ({ name: m.label, count: data.missing[m.key], search: m.search })).filter((m) => m.count > 0)}
            total={t.contacts}
            empty="Every contact is complete."
            onPick={(d) => search(d.search)}
          />
        </section>

        <section className="panel chart-panel half">
          <h2 className="panel-title">History by type</h2>
          <p className="cell-muted small">All time</p>
          <BarList data={data.interactionsByType.filter((x) => x.count).map((x) => ({ name: TYPE_NAMES[x.name], count: x.count }))}
            total={t.interactions} unit={['entry', 'entries']} empty="Nothing logged yet." />
        </section>
      </div>
    </>
  );
}
