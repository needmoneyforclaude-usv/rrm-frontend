import {useEffect, useState} from 'react';
import {useOutletContext} from 'react-router-dom';
import {getTeams} from '../api/auth.js';
import {updatePreferences} from '../api/users.js';
import {affiliationYears, loyaltyDiscount} from '../utils/pricing.js';

const ROLE_LABELS = {
  ADMIN: 'Administrator',
  LEAD: 'Team Lead',
  MEMBER: 'Membru',
};

/**
 * Profilul utilizatorului: datele contului si setarile de notificare.
 * @return {JSX.Element}
 */
export default function ProfilePage() {
  const {user, loading} = useOutletContext();
  const [teamName, setTeamName] = useState('');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [savedValue, setSavedValue] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) {
      return;
    }
    setEmailNotifications(user.email_notifications !== false);
    setSavedValue(user.email_notifications !== false);
    if (user.team_id) {
      getTeams()
          .then((teams) => setTeamName(
              teams.find((t) => t.id === user.team_id)?.name || ''))
          .catch(() => setTeamName(''));
    }
  }, [user]);

  if (loading || !user) {
    return <p className="muted">Se incarca...</p>;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const updated = await updatePreferences(emailNotifications);
      setSavedValue(updated.email_notifications);
      setSuccess('Setarile de notificare au fost salvate.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const years = affiliationYears(user.affiliation_date);
  const changed = emailNotifications !== savedValue;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Profilul meu</h1>
          <p className="muted small">Datele contului si notificarile.</p>
        </div>
      </div>

      <div className="profile-grid">
        <div className="card">
          <h2>Cont</h2>
          <dl className="details-list">
            <div><dt>Nume</dt><dd>{user.name}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Rol</dt><dd>{ROLE_LABELS[user.role] || user.role}</dd></div>
            {user.team_id && (
              <div><dt>Echipa</dt><dd>{teamName || '-'}</dd></div>
            )}
            <div>
              <dt>Afiliat din</dt>
              <dd>
                {new Date(user.affiliation_date).toLocaleDateString('ro-RO')}
                {' '}({years} {years === 1 ? 'an' : 'ani'})
              </dd>
            </div>
            {user.role !== 'ADMIN' && (
              <div>
                <dt>Reducere loyalty</dt>
                <dd>{loyaltyDiscount(user.affiliation_date)}%</dd>
              </div>
            )}
          </dl>
        </div>

        <form className="card" onSubmit={handleSubmit}>
          <h2>Notificari</h2>
          <p className="muted small">
            Notificarile din aplicatie (clopotelul din dreapta sus) le primesti
            mereu. Poti alege sa le primesti si pe email.
          </p>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => {
                setEmailNotifications(e.target.checked);
                setSuccess('');
              }}
            />
            Primesc si email la confirmarea, anularea sau mentenanta
            rezervarilor
          </label>
          {error && <p className="message message-error">{error}</p>}
          {success && <p className="message message-success">{success}</p>}
          <div className="dialog-actions">
            <button type="submit" className="btn"
              disabled={saving || !changed}>
              {saving ? 'Se salveaza...' : 'Salveaza'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
