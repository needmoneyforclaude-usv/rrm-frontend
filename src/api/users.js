import {apiRequest} from './client.js';

export function getUsers() {
  return apiRequest('/api/users');
}

export function updateUser(userId, data) {
  return apiRequest(`/api/users/${userId}`, {method: 'PUT', body: data});
}

export function updatePreferences(emailNotifications) {
  return apiRequest('/api/users/me/preferences', {
    method: 'PUT',
    body: {email_notifications: emailNotifications},
  });
}
