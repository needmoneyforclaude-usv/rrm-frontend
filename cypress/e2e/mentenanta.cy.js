/**
 * NEED-65 / NEED-90: adminul seteaza o perioada de mentenanta, iar
 * rezervarile din interval trebuie anulate. Testul ruleaza pe fiecare set de
 * date din cypress/fixtures/mentenanta.json.
 *
 * Datele de test: utilizatorii din RRM.sql (parola 1234).
 */
import seturi from '../fixtures/mentenanta.json';

const REASON = 'Test Cypress mentenanta';

/**
 * O zi lucratoare din urmatoarele 7-40 de zile, diferita pentru fiecare set,
 * ca seturile sa nu se loveasca intre ele sau de rezervarile existente.
 * Ziua trebuie sa ramana in fereastra de rezervare din NEED-47
 * (minim 14 zile pentru orice echipa, 49 pentru echipa lui Ion).
 * @param {number} index pozitia setului de date
 * @return {string} data in formatul AAAA-LL-ZZ
 */
function futureDay(index) {
  const date = new Date();
  date.setDate(date.getDate() + 7 + index * 5 +
    Math.floor(Math.random() * 6));
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1);
  }
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

/**
 * @param {string} email
 * @return {!Cypress.Chainable<string>} tokenul JWT
 */
function apiLogin(email) {
  return cy.request('POST', '/api/auth/login', {email, password: '1234'})
      .its('body.token');
}

/**
 * @param {string} token
 * @return {!Object} header-ul Authorization
 */
function authHeader(token) {
  return {Authorization: `Bearer ${token}`};
}

/**
 * @param {string} text
 * @return {!RegExp} potrivire exacta (ex. "Brat robotic UR5", nu "UR5e")
 */
function exact(text) {
  return new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
}

describe('Mentenanta resurselor (admin) - mai multe seturi de date', () => {
  seturi.forEach((set, index) => {
    describe(`Set ${index + 1}: ${set.nume}`, () => {
      const day = futureDay(index);
      let resource;
      const reservationIds = [];

      before(() => {
        cy.request('/api/resources').then(({body}) => {
          resource = body.find((r) => r.name === set.resursa);
          expect(resource, `resursa ${set.resursa}`).to.exist;

          set.rezervari.forEach((rez) => {
            apiLogin(rez.lead).then((token) => {
              cy.request({
                method: 'POST',
                url: '/api/reservations',
                headers: authHeader(token),
                body: {
                  resource_id: resource.id,
                  start_time: `${day}T${rez.start}`,
                  end_time: `${day}T${rez.end}`,
                  purpose: `Cypress set ${index + 1}`,
                },
              }).then(({body: created}) => {
                reservationIds.push(created.id);
                if (rez.aprobata) {
                  apiLogin('admin@usv.ro').then((adminToken) => {
                    cy.request({
                      method: 'POST',
                      url: `/api/reservations/${created.id}/approve`,
                      headers: authHeader(adminToken),
                    }).its('body.status').should('eq', 'CONFIRMED');
                  });
                }
              });
            });
          });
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
          // rezervarile care au ramas active nu raman in baza
          reservationIds.forEach((id) => {
            cy.request({url: `/api/reservations/${id}`,
              headers: authHeader(token)}).then(({body}) => {
              if (['PENDING', 'CONFIRMED'].includes(body.status)) {
                cy.request({method: 'POST',
                  url: `/api/reservations/${id}/cancel`,
                  headers: authHeader(token), body: {}});
              }
            });
          });
        });
      });

      it(set.asteptat.invalid ?
          'nu permite salvarea' :
          `anuleaza ${set.asteptat.afectate} rezervare(i)`, () => {
        cy.visit('/login');
        cy.get('input[type=email]').type('admin@usv.ro');
        cy.get('input[type=password]').type('1234');
        cy.get('button[type=submit]').click();
        cy.location('pathname').should('not.eq', '/login');

        cy.visit('/admin/maintenance');
        cy.contains('td', exact(set.resursa)).parents('tr')
            .contains('button', 'Seteaza mentenanta')
            .click();

        cy.get('.dialog').within(() => {
          cy.get('input[type=datetime-local]').eq(0)
              .type(`${day}T${set.mentenanta.start}`);
          cy.get('input[type=datetime-local]').eq(1)
              .type(`${day}T${set.mentenanta.end}`);
          cy.get('input[type=text]').type(REASON);

          if (set.asteptat.invalid) {
            cy.get('button[type=submit]').should('be.disabled');
            cy.contains('button', 'Renunta').click();
            return;
          }
          if (set.asteptat.afectate === 0) {
            cy.get('.affected').should('contain', 'Nicio rezervare');
            cy.get('button[type=submit]').should('have.text', 'Salveaza');
          } else {
            cy.get('.affected-warning')
                .should('contain', `${set.asteptat.afectate} rezerv`);
            cy.get('button[type=submit]')
                .should('have.text', 'Salveaza si anuleaza');
          }
          cy.get('button[type=submit]').click();
        });

        cy.get('.dialog').should('not.exist');

        apiLogin('admin@usv.ro').then((token) => {
          cy.request({url: `/api/resources/${resource.id}/maintenance`,
            headers: authHeader(token)}).then(({body}) => {
            const saved = body.filter((m) => m.reason === REASON);
            expect(saved, 'mentenanta salvata')
                .to.have.length(set.asteptat.invalid ? 0 : 1);
          });
          (set.asteptat.stari || []).forEach((stare, i) => {
            cy.wrap(null).then(() => {
              cy.request({url: `/api/reservations/${reservationIds[i]}`,
                headers: authHeader(token)})
                  .its('body.status').should('eq', stare);
            });
          });
        });
      });
    });
  });
});
