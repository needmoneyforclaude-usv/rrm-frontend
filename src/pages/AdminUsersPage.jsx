import {useEffect, useMemo, useState} from 'react';
import {useOutletContext} from 'react-router-dom';
import {getTeams} from '../api/auth.js';
import {getUsers} from '../api/users.js';
import EditUserDialog from '../components/EditUserDialog.jsx';
import {affiliationYears, loyaltyDiscount} from '../utils/pricing.js';

const ROLE_LABELS = {
  MEMBER: 'Membru',
  LEAD: 'Team Lead',
  ADMIN: 'Administrator',
};

const ROLE_FILTERS = [
  {value: '', label: 'Toate rolurile'},
  {value: 'MEMBER', label: 'Membri'},
  {value: 'LEAD', label: 'Team Lead-uri'},
  {value: 'ADMIN', label: 'Administratori'},
];

function formatDate(value) {
  return `${value.slice(8, 10)}.${value.slice(5, 7)}.${value.slice(0, 4)}`;
}

export default function AdminUsersPage() {
  const {user, loading: userLoading} = useOutletContext();
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [teamId, setTeamId] = useState('');
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAdmin = user?.role === 'ADMIN';

  const loadUsers = () => {
    setLoading(true);
    getUsers()
        .then((data) => {
          setUsers(data);
          setError('');
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!isAdmin) {
      return;
    }
    loadUsers();
    getTeams().then(setTeams).catch(() => null);
  }, [isAdmin]);

  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    return users.filter((u) =>
      (!role || u.role === role) &&
      (!teamId || String(u.team_id) === teamId) &&
      (!text || u.name.toLowerCase().includes(text) ||
        u.email.toLowerCase().includes(text)));
  }, [users, search, role, teamId]);

  const handleSaved = (saved) => {
    setEditing(null);
    setSuccess(`Datele lui ${saved.name} au fost actualizate.`);
    loadUsers();
  };

  if (userLoading) {
    return <p className="muted">Se incarca...</p>;
  }
  if (!isAdmin) {
    return (
      <p className="message">
        Aceasta pagina este disponibila doar administratorilor.
      </p>
    );
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Utilizatori</h1>
          <p className="muted small">
            Rolul, echipa si data afilierii fiecarui cont. Data afilierii
            stabileste reducerea si cu cate zile inainte se poate rezerva.
          </p>
        </div>
      </div>

      <div className="filters-row">
        <input
          className="search-input"
          type="search"
          placeholder="Cauta dupa nume sau email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {ROLE_FILTERS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
        <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
          <option value="">Toate echipele</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {error && <p className="message message-error">{error}</p>}
      {success && <p className="message message-success">{success}</p>}
      {loading ? (
        <p className="muted">Se incarca utilizatorii...</p>
      ) : visible.length === 0 ? (
        <p className="message">Nu exista utilizatori pentru filtrele alese.</p>
      ) : (
        <div className="card table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Nume</th>
                <th>Email</th>
                <th>Rol</th>
                <th>Echipa</th>
                <th>Afiliat din</th>
                <th>Vechime</th>
                <th>Reducere</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{ROLE_LABELS[u.role] || u.role}</td>
                  <td>{u.team_name || <span className="muted">&mdash;</span>}</td>
                  <td>{formatDate(u.affiliation_date)}</td>
                  <td>{affiliationYears(u.affiliation_date)} ani</td>
                  <td>{loyaltyDiscount(u.affiliation_date)}%</td>
                  <td className="table-actions">
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setSuccess('');
                        setEditing(u);
                      }}
                    >
                      Editeaza
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && (
        <p className="muted small">{visible.length} utilizatori afisati</p>
      )}
      {editing && (
        <EditUserDialog
          user={editing}
          teams={teams}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
