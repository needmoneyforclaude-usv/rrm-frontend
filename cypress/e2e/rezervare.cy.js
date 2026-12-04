const RESOURCE_NAME = 'Sala C105';
const WEEKS_AHEAD = 4;

function apiLogin(email) {
  return cy.request('POST', '/api/auth/login', {email, password: '1234'})
      .its('body.token');
}

function uiLogin(email) {
  cy.visit('/login');
  cy.get('input[type=email]').type(email);
  cy.get('input[type=password]').type('1234');
  cy.get('button[type=submit]').click();
  cy.location('pathname').should('not.eq', '/login');
}

describe('Rezervarea unei resurse', () => {
  const purpose = `Test Cypress ${Date.now()}`;
  let resource;

  before(() => {
    cy.request('/api/resources').then(({body}) => {
      resource = body.find((r) => r.name === RESOURCE_NAME);
      expect(resource, 'resursa de test').to.exist;
    });
  });

  after(() => {
    apiLogin('ion@usv.ro').then((token) => {
      const headers = {Authorization: `Bearer ${token}`};
      cy.request({url: '/api/reservations', headers}).then(({body}) => {
        body.filter((r) => r.purpose === purpose &&
          ['PENDING', 'CONFIRMED'].includes(r.status))
            .forEach((r) => {
              cy.request({method: 'POST',
                url: `/api/reservations/${r.id}/cancel`, headers, body: {}});
            });
      });
    });
  });

  it('Team Lead-ul trimite cererea, adminul o aproba', () => {
    uiLogin('ion@usv.ro');
    cy.visit(`/resources/${resource.id}`);
    for (let i = 0; i < WEEKS_AHEAD; i++) {
      cy.get('.calendar-toolbar button').last().click();
    }

    cy.get('.slot-free').first().click();

    cy.get('.dialog').within(() => {
      cy.get('.price-total').should('be.visible');
      cy.get('input[type=text]').type(purpose);
      cy.contains('button', 'Trimite cererea').click();
    });
    cy.get('.dialog').should('not.exist');
    cy.get('.slot-requested').should('have.length.at.least', 1);

    uiLogin('admin@usv.ro');
    cy.visit('/admin/requests');
    cy.contains('tr', purpose).contains('button', 'Aproba').click();
    cy.get('.message-success').should('contain', 'aprobata');
    cy.contains('tr', purpose).should('not.exist');

    uiLogin('ion@usv.ro');
    cy.visit(`/resources/${resource.id}`);
    for (let i = 0; i < WEEKS_AHEAD; i++) {
      cy.get('.calendar-toolbar button').last().click();
    }
    cy.get('.slot-team').should('have.length.at.least', 1);

    cy.visit('/reservations');
    cy.contains('tr', RESOURCE_NAME).should('exist');
  });
});
