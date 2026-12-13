// cv-redesign-AC-14
describe('Prueba de portfolio', () => {
  beforeEach(() => {
    cy.visit('http://localhost:4200/#about');
  });

  it('Cambiar a dark mode', () => {
    cy.get('body').should('have.class', 'dark').and('not.have.class', 'light');
    cy.get('.theme-toggle').click();
    cy.get('body').should('have.class', 'light').and('not.have.class', 'dark');
  });

  it('validar que el  link de IN abra', () => {
    cy.get('[href="https://www.linkedin.com/in/everit-jhon"]').click();
  });

  it('validar que el link de PDF cv sigue el idioma', () => {
    cy.get('#cv').should('have.attr', 'href').and('match', /assets\/cv-es\.pdf$/);
    cy.get('.pill-trigger').click();
    cy.get('.menu-item').contains('en').click();
    cy.get('#cv').should('have.attr', 'href').and('match', /assets\/cv-en\.pdf$/);
  });

  it('validar que el link de enviar correo abra ', () => {
    cy.get(
      '[href="mailto:everitjhon@gmail.com?subject=Contacto - Everit Jhon, Frontend Developer"] > ng-icon > svg > path'
    );
  });

  it('validar que la flecha se presente y suba', () => {
    cy.scrollTo(0, 200).then(() => {
      cy.get('.scroll-top').should('be.visible');
      cy.get('.scroll-top').click({ force: true });
    });
  });

  it('validar la navegacion del menu', () => {
    cy.get('li[data-anim="nav"] a[href="#technologies"]').click({ force: true });
    cy.get('.technologies-container').should('exist');

    cy.get('li[data-anim="nav"] a[href="#projects"]').click({ force: true });
    cy.get('.projects-container').should('exist');

    cy.get('li[data-anim="nav"] a[href="#experience"]').click({ force: true });
    cy.get('.timeline-item').should('exist');

    cy.get('li[data-anim="nav"] a[href="#about"]').click({ force: true });
    cy.get('#about').should('exist');
  });

  // cv-redesign-AC-6
  it('hover/tilt inline transform survives on revealed cards (.revealed no longer !important)', () => {
    cy.document().then((doc) => {
      const el = doc.createElement('div');
      el.className = 'reveal revealed';
      el.style.transition = 'none';
      el.style.transform = 'translateX(17px)';
      doc.body.appendChild(el);
      cy.window().should((win) => {
        expect(win.getComputedStyle(el).transform).to.eq('matrix(1, 0, 0, 1, 17, 0)');
      });
      cy.then(() => el.remove());
    });
  });

  // cv-redesign-AC-14
  it('scroll progress bar y custom cursor existen y el chatbot responde', () => {
    cy.get('app-scroll-indicator').should('exist');
    cy.get('app-custom-cursor').should('exist');
    cy.get('.chatbot-container').scrollIntoView();
    cy.get('.chatbot-container input').type('hola{enter}');
    cy.get('.message.user').should('exist');
    cy.get('.message.bot').should('have.length.at.least', 1);
  });
});
