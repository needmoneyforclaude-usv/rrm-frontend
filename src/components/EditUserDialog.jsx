import {useState} from 'react';
import {updateUser} from '../api/users.js';

const ROLES = [
  {value: 'MEMBER', label: 'Membru'},
  {value: 'LEAD', label: 'Team Lead'},
  {value: 'ADMIN', label: 'Administrator'},
];

export default function EditUserDialog({user, teams, onClose, onSaved}) {
  const [form, setForm] = useState({
    role: user.role,
    teamId: user.team_id ? String(user.team_id) : '',
    affiliationDate: user.affiliation_date,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    setForm({...form, [event.target.name]: event.target.value});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = await updateUser(user.id, {
        role: form.role,
        team_id: form.role === 'ADMIN' || !form.teamId ?
          null : Number(form.teamId),
        affiliation_date: form.affiliationDate,
      });
      onSaved(saved);
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  };

  return (
    <div className="dialog-backdrop">
      <form className="dialog" role="dialog" aria-modal="true"
        onSubmit={handleSubmit}>
        <h2>Editeaza {user.name}</h2>
        <p className="muted">{user.email}</p>
        <label>
          Rol
          <select name="role" value={form.role} onChange={handleChange}>
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>{role.label}</option>
            ))}
          </select>
        </label>
        {form.role !== 'ADMIN' && (
          <label>
            Echipa
            <select name="teamId" value={form.teamId} onChange={handleChange}
              required>
              <option value="">Alege echipa</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>{team.name}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Data afilierii
          <input type="date" name="affiliationDate"
            value={form.affiliationDate} onChange={handleChange} required />
        </label>
        {error && <p className="message message-error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary"
            onClick={onClose} disabled={saving}>
            Renunta
          </button>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Se salveaza...' : 'Salveaza'}
          </button>
        </div>
      </form>
    </div>
  );
}
