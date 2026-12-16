/// <reference types="cypress" />

const USERNAME = Cypress.env("username");
const PASSWORD = Cypress.env("password");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Wait for the transient *login/loading* overlay to disappear.
 * Only call this right after a login action where the overlay is guaranteed
 * to be temporary. Do NOT call it in page-navigation contexts because
 * the Vuetify navigation-drawer scrim registers as .v-overlay--active and
 * may be permanently present, causing an infinite wait.
 */
function waitForLoginOverlayClear(timeout = 30000) {
  cy.get('.v-overlay--active', { timeout }).should('not.exist');
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

/**
 * If a mid-session re-authentication dialog appeared (HTTP 401 scenario),
 * fill in credentials and log in again so the pending operation can continue.
 */
Cypress.Commands.add('handleReauth', () => {
  cy.wait(800);
  cy.document().then((doc) => {
    const submitBtn = doc.querySelector<HTMLElement>('[data-cy="submit-btn"]');
    if (submitBtn && submitBtn.offsetParent !== null) {
      cy.log('Re-auth required — logging in inside dialog');
      cy.get('input[type="text"]:visible').last().clear().type(USERNAME, { log: false, parseSpecialCharSequences: false });
      cy.get('input[type="password"]:visible').last().clear().type(PASSWORD, { log: false, parseSpecialCharSequences: false });
      cy.get('[data-cy="submit-btn"]:visible').click({ force: true });
      cy.wait(2500);
    }
  });
});

/**
 * Custom Cypress command: Login to the application.
 * Performs a fresh login every time to guarantee a valid session.
 * Handles the "repeated login" confirmation dialog when another session
 * is already active for the same account.
 */
Cypress.Commands.add('login', () => {
  cy.visit('/');
  cy.get('input[type="text"]').should('be.visible').clear().type(USERNAME, { log: false, parseSpecialCharSequences: false });
  cy.get('input[type="password"]').should('be.visible').clear().type(PASSWORD, { log: false, parseSpecialCharSequences: false });
  cy.contains('button', 'Войти').click({ force: true });

  cy.wait(1500);

  // Handle "repeated login" confirmation dialog (another active session exists)
  cy.get('body').then(($body) => {
    if ($body.find('button:contains("Да")').length) {
      cy.contains('button', 'Да').click({ force: true });
      cy.wait(1500);
    }
  });

  // The login modal backdrop is a transient overlay — wait for it to clear
  waitForLoginOverlayClear(30000);
  cy.wait(500);
});

/**
 * Custom Cypress command: Navigate to "Адреса проживающих" page.
 * Uses force:true because the Vuetify navigation-drawer scrim (.v-overlay__scrim)
 * may cover the card during page initialisation even on large viewports.
 */
Cypress.Commands.add('navigateToAddresses', () => {
  cy.get('[data-test-id="Адреса проживающих"]').first().click({ force: true });
  cy.url().should('include', '/accounts');
  cy.get('[data-cy="stack-table"]', { timeout: 15000 }).should('be.visible');
  cy.wait(300);
});

/**
 * Custom Cypress command: Open the "Add record" dropdown and select "Район".
 * Waits for the creation dialog to fully load before resolving.
 */
Cypress.Commands.add('openCreateRayonDialog', () => {
  // force:true bypasses any residual v-overlay__scrim that may cover the button
  cy.get('[data-cy="btn-add"]')
    .should('be.visible')
    .should('not.be.disabled')
    .click({ force: true });
  cy.get('[data-cy="stack-menu-list"]', { timeout: 10000 }).should('be.visible');
  cy.contains('[data-cy="stack-menu-list-item"]', 'Район').click();
  // Wait for the dialog shell to appear
  cy.get('[data-cy="stack-dialog"]', { timeout: 15000 }).should('be.visible');
  // Form data is loaded asynchronously — a 401 here shows a re-auth dialog instead
  cy.handleReauth();
  // Wait for the form fields to be ready (generous timeout for slow demo server)
  cy.get('[data-test-id="Название района"]', { timeout: 45000 }).should('be.visible');
  cy.get('[data-test-id="Номер в списке"]', { timeout: 5000 }).should('be.visible');
});

declare global {
  namespace Cypress {
    interface Chainable {
      login(): Chainable<void>;
      navigateToAddresses(): Chainable<void>;
      openCreateRayonDialog(): Chainable<void>;
      handleReauth(): Chainable<void>;
    }
  }
}

export {};
