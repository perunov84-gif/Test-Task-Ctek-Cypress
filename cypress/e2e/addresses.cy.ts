/// <reference types="cypress" />

/**
 * Test suite: Адресный фонд → Адреса проживающих
 *
 * Covers:
 *  1.  Successful login
 *  2.  Navigation to the section
 *  3.  "Add record" dropdown and menu items
 *  4.  "Район (создание)" dialog structure
 *  5.  Required-field validation in the dialog
 *  6.  Adding a "Район" record to the table
 *  7.  Editing the created record
 *  8.  Deleting the record
 */

// Unique names generated once per file execution.
// They must NOT be substrings of each other to allow clean "not.exist" assertions.
const timestamp = Date.now();
const TEST_RAYON_NAME        = `Авт_Р_${timestamp}_ориг`;
const TEST_RAYON_NAME_EDITED = `Авт_Р_${timestamp}_ред`;

describe('Адресный фонд — Адреса проживающих', () => {
  // ─────────────────────────────────────────────────────────────────────
  // TEST 1 — Login
  // ─────────────────────────────────────────────────────────────────────
  before(() => {
    if (!Cypress.env("username") || !Cypress.env("password")) {
      throw new Error("Set CTEK_USERNAME and CTEK_PASSWORD before running Cypress");
    }
  });

  it('1. Авторизация: успешный вход в систему', () => {
    // Verify the login form directly (without cy.session cache)
    cy.visit('/');

    // Login form elements are present
    cy.get('input[type="text"]').should('be.visible');
    cy.get('input[type="password"]').should('be.visible');
    cy.contains('button', 'Войти').should('be.visible');

    cy.get('input[type="text"]').clear().type(Cypress.env("username"), { log: false, parseSpecialCharSequences: false });
    cy.get('input[type="password"]').clear().type(Cypress.env("password"), { log: false, parseSpecialCharSequences: false });
    cy.contains('button', 'Войти').click({ force: true });

    cy.wait(1500);

    // Handle optional "repeated login" dialog
    cy.get('body').then(($body) => {
      if ($body.find('button:contains("Да")').length) {
        cy.contains('button', 'Да').click({ force: true });
        cy.wait(1500);
      }
    });

    // After successful login: overlays are gone and the home page is shown
    cy.get('.v-overlay--active', { timeout: 30000 }).should('not.exist');
    cy.url().should('include', '/fl/');
    cy.contains('Адреса проживающих').should('be.visible');
  });

  // ─────────────────────────────────────────────────────────────────────
  // TEST 2 — Navigation
  // ─────────────────────────────────────────────────────────────────────
  it('2. Навигация к разделу «Адреса проживающих»', () => {
    cy.login();

    // Click the card on the home page
    cy.contains('Адреса проживающих').first().click();

    // URL must contain /accounts
    cy.url().should('include', '/accounts');

    // The table toolbar and table itself are visible
    cy.get('[data-cy="stack-table-toolbar"]').should('be.visible');
    cy.get('[data-cy="stack-table"]').should('be.visible');

    // Toolbar title contains section name
    cy.get('[data-cy="stack-table-toolbar"]').should('contain', 'Адреса проживающих');

    // Core toolbar buttons are present
    cy.get('[data-cy="btn-add"]')
      .should('be.visible')
      .should('not.be.disabled')
      .should('have.attr', 'title', 'Добавить запись');
    cy.get('[data-cy="btn-filter"]').first().should('be.visible');
  });

  // ─────────────────────────────────────────────────────────────────────
  // TEST 3 — "Add record" dropdown
  // ─────────────────────────────────────────────────────────────────────
  it('3. Выпадающий список кнопки «Добавить запись» содержит уровень «Район»', () => {
    cy.login();
    cy.navigateToAddresses();

    // Click the + button
    cy.get('[data-cy="btn-add"]').click();

    // Dropdown list appears
    cy.get('[data-cy="stack-menu-list"]', { timeout: 10000 }).should('be.visible');

    // All expected hierarchy levels are present
    const expectedItems = [
      'Район',
      'Линейный участок',
      'Муниципальный район',
      'Город',
      'Населенный пункт',
      'Улица',
      'Дом',
      'Помещение',
      'Лицевой счет',
    ];
    expectedItems.forEach((item) => {
      cy.contains('[data-cy="stack-menu-list-item"]', item).should('be.visible');
    });

    // "Район" is specifically present and clickable
    cy.contains('[data-cy="stack-menu-list-item"]', 'Район')
      .should('be.visible')
      .should('have.attr', 'role', 'menuitem');

    // Close the dropdown without selecting
    cy.get('body').type('{esc}');
    // Vuetify uses v-show for menus, so the element stays in DOM but becomes invisible
    cy.get('[data-cy="stack-menu-list"]').should('not.be.visible');
  });

  // ─────────────────────────────────────────────────────────────────────
  // TEST 4 — "Район (создание)" dialog structure
  // ─────────────────────────────────────────────────────────────────────
  it('4. Диалоговое окно «Район (создание)»: структура и обязательные элементы', () => {
    cy.login();
    cy.navigateToAddresses();
    cy.openCreateRayonDialog();

    // Dialog container is visible
    cy.get('[data-cy="stack-dialog"]').should('be.visible');

    // Dialog title is correct
    cy.get('.v-dialog--active .v-toolbar__title')
      .should('be.visible')
      .and('contain', 'Район (создание)');

    // Required form fields are present
    cy.contains('label', 'Название района*').should('be.visible');
    cy.contains('label', 'Номер в списке*').should('be.visible');
    cy.get('[data-test-id="Название района"]').should('be.visible');
    cy.get('[data-test-id="Номер в списке"]').should('be.visible');

    // Nested "Параметры" section is present
    cy.get('[data-cy="form"]').should('contain', 'Параметры');

    // Action buttons
    cy.get('[data-cy="btn-save"]')
      .should('be.visible')
      .and('contain', 'Внести');
    cy.get('[data-cy="btn-cancel"]')
      .should('be.visible')
      .and('contain', 'Отмена');
    cy.get('[data-cy="btn-close"]').should('be.visible');

    // Close the dialog via "Отмена"
    cy.get('[data-cy="btn-cancel"]').click();
    cy.get('[data-cy="stack-dialog"]').should('not.exist');
  });

  // ─────────────────────────────────────────────────────────────────────
  // TEST 5 — Required-field validation
  // ─────────────────────────────────────────────────────────────────────
  it('5. Валидация: кнопка «Внести» становится недоступной при очистке обязательных полей', () => {
    cy.login();
    cy.navigateToAddresses();
    cy.openCreateRayonDialog();

    // "Номер в списке" is auto-populated. Clearing it leaves both required fields empty.
    cy.get('[data-test-id="Номер в списке"]').clear();
    cy.get('[data-test-id="Номер в списке"]').blur();

    // The save button must be disabled when required fields are empty
    cy.get('[data-cy="btn-save"]').should('be.disabled');

    // Cancel
    cy.get('[data-cy="btn-cancel"]').click();
    cy.get('.v-dialog__content--active').should('not.exist');
  });

  // ─────────────────────────────────────────────────────────────────────
  // TEST 6 — Add "Район" record
  // ─────────────────────────────────────────────────────────────────────
  it('6. Добавление записи уровня «Район» в таблицу', () => {
    cy.login();
    cy.navigateToAddresses();
    cy.openCreateRayonDialog();

    // Fill in the district name
    cy.get('[data-test-id="Название района"]').type(TEST_RAYON_NAME);

    // The save button must become enabled
    cy.get('[data-cy="btn-save"]').should('not.be.disabled');

    // Save the record
    cy.get('[data-cy="btn-save"]').click();

    // If a 401 was returned the app shows a re-auth dialog — handle it
    cy.handleReauth();

    // Dialog must close (allow extra time after potential re-auth)
    cy.get('[data-cy="stack-dialog"]', { timeout: 20000 }).should('not.exist');

    // The new record must appear in the table
    cy.contains(TEST_RAYON_NAME, { timeout: 15000 }).should('be.visible');
  });

  // ─────────────────────────────────────────────────────────────────────
  // TEST 7 — Edit the created record
  // ─────────────────────────────────────────────────────────────────────
  it('7. Редактирование записи «Район»', () => {
    cy.login();
    cy.navigateToAddresses();

    // Locate the row with the test record and click its edit button
    cy.contains('tr', TEST_RAYON_NAME)
      .find('[data-cy="btn-edit"]')
      .click({ force: true });

    // Edit dialog opens
    cy.get('[data-cy="stack-dialog"]', { timeout: 15000 }).should('be.visible');

    // Title confirms editing (not creation)
    cy.get('.v-dialog--active .v-toolbar__title').should('contain', 'Район (редактирование)');

    // The name field is pre-filled with the current name
    cy.get('[data-test-id="Название района"]').should('have.value', TEST_RAYON_NAME);

    // Replace the name by: 1) invoking val('') to clear programmatically,
    // 2) firing the 'input' event so Vue's v-model picks up the change,
    // 3) then typing the new name character-by-character (triggering 'input' each time).
    cy.get('[data-test-id="Название района"]')
      .should('not.be.disabled')
      .invoke('val', '')
      .trigger('input')
      .type(TEST_RAYON_NAME_EDITED);

    // Trigger blur so Vue validation and dirty-state checks run
    cy.get('[data-test-id="Название района"]').blur();
    cy.wait(300);

    // The save button ("Сохранить") must become enabled after making a change
    cy.get('[data-cy="btn-save"]')
      .should('not.be.disabled')
      .and('contain', 'Сохранить');

    // Save the change
    cy.get('[data-cy="btn-save"]').click();

    // Handle potential re-auth (401) scenario
    cy.handleReauth();

    // Dialog must close
    cy.get('.v-dialog__content--active', { timeout: 20000 }).should('not.exist');

    // Updated name is visible in the table
    cy.contains(TEST_RAYON_NAME_EDITED, { timeout: 15000 }).should('be.visible');

    // Old name is no longer in the table
    cy.contains(TEST_RAYON_NAME).should('not.exist');
  });

  // ─────────────────────────────────────────────────────────────────────
  // TEST 8 — Delete the record
  // ─────────────────────────────────────────────────────────────────────
  it('8. Удаление записи «Район» из таблицы', () => {
    cy.login();
    cy.navigateToAddresses();

    // Select the row by checking its checkbox
    cy.contains('tr', TEST_RAYON_NAME_EDITED)
      .find('[data-cy="checkbox"]')
      .click({ force: true });

    // After selecting a row the toolbar changes to "selection mode" and shows
    // the delete button and the row counter
    cy.get('[data-cy="stack-table-toolbar"]', { timeout: 10000 }).should(
      'contain',
      'Выбрано записей: 1'
    );
    cy.get('[data-cy="btn-delete"]')
      .should('be.visible')
      .should('not.be.disabled')
      .should('have.attr', 'title', 'Удалить выбранные записи');

    // Click the delete button
    cy.get('[data-cy="btn-delete"]').click();

    // Confirmation dialog must appear
    cy.get('[role="dialog"]', { timeout: 10000 }).should('be.visible');
    cy.contains('Вы уверены, что хотите удалить').should('be.visible');

    // Confirm deletion
    cy.contains('button', 'Да').click({ force: true });

    // Handle potential re-auth (401) scenario after delete confirmation
    cy.handleReauth();

    // Wait for the confirmation dialog to close
    cy.contains('Вы уверены, что хотите удалить', { timeout: 15000 }).should('not.exist');
    cy.get('.v-dialog__content--active', { timeout: 15000 }).should('not.exist');

    // The deleted record must no longer appear in the table
    cy.contains(TEST_RAYON_NAME_EDITED).should('not.exist');
  });
});
