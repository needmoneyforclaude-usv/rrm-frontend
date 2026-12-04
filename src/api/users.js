import {apiRequest} from './client.js';

export function updatePreferences(emailNotifications) {
  return apiRequest('/api/users/me/preferences', {
    method: 'PUT',
    body: {email_notifications: emailNotifications},
  });
}
