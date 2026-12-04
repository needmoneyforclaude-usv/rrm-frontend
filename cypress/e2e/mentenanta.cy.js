const RESOURCE_NAME = 'Statie de lucru RTX 4090';
const REASON = 'Test Cypress mentenanta';

function futureSlot() {
  const date = new Date();
  date.setDate(date.getDate() + 21 + Math.floor(Math.random() * 60));
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1);
  }
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
  const hour = 8 + 2 * Math.floor(Math.random() * 6);
  const pad = (h) => String(h).padStart(2, '0');
  return {
    day,
    start: `${day}T${pad(hour)}:00`,
    end: `${day}T${pad(hour + 2)}:00`,
  };
}

function apiLogin(email) {
  return cy.request('POST', '/api/auth/login', {email, password: '1234'})
      .its('body.token');
}

function authHeader(token) {
  return {Authorization: `Bearer ${token}`};
}

describe('Mentenanta resurselor (admin)', () => {
  const slot = futureSlot();
  let resource;
  let reservationId;

  before(() => {
    cy.request('/api/resources').then(({body}) => {
      resource = body.find((r) => r.name === RESOURCE_NAME);
      expect(resource, 'resursa de test').to.exist;
    });

    apiLogin('ion@usv.ro').then((token) => {
      cy.request({
        method: 'POST',
        url: '/api/reservations',
        headers: authHeader(token),
        body: {
          resource_id: resource.id,
          start_time: slot.start,
          end_time: slot.end,
          purpose: 'Rezervare pentru testul Cypress',
        },
      }).then(({body}) => {
        reservationId = body.id;
        expect(body.status).to.eq('PENDING');
      });
    });

    apiLogin('admin@usv.ro').then((token) => {
      cy.request({
        method: 'POST',
        url: `/api/reservations/${reservationId}/approve`,
        headers: authHeader(token),
      }).its('body.status').should('eq', 'CONFIRMED');
    });
  });

  after(() => {
    apiLogin('admin@usv.ro').then((token) => {
      cy.request({url: `/api/resources/${resource.id}/maintenance`,
        headers: authHeader(token)}).then(({body}) => {
        body.filter((m) => m.reason === REASON).forEach((m) => {
          cy.request({method: 'DELETE', url: `/api/maintenance/${m.id}`,
            headers: authHeader(token)});
        });
      });
    });
  });

  it('anuleaza rezervarea afectata de mentenanta', () => {
    cy.visit('/login');
    cy.get('input[type=email]').type('admin@usv.ro');
    cy.get('input[type=password]').type('1234');
    cy.get('button[type=submit]').click();
    cy.location('pathname').should('not.eq', '/login');

    cy.visit('/admin/maintenance');
    cy.contains('tr', RESOURCE_NAME)
        .contains('button', 'Seteaza mentenanta')
        .click();

    cy.get('.dialog').within(() => {
      cy.get('input[type=datetime-local]').eq(0).type(`${slot.day}T08:00`);
      cy.get('input[type=datetime-local]').eq(1).type(`${slot.day}T20:00`);
      cy.get('input[type=text]').type(REASON);
      cy.get('.affected-warning').should('contain', '1');
      cy.contains('button', 'Salveaza si anuleaza').click();
    });

    cy.get('.dialog').should('not.exist');

    apiLogin('admin@usv.ro').then((token) => {
      cy.request({
        url: `/api/reservations/${reservationId}`,
        headers: authHeader(token),
      }).its('body.status').should('eq', 'CANCELLED');
    });
  });
});
