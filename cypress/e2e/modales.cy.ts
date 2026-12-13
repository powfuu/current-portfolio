// cv-redesign-AC-14
describe('pruebas automatizadas modales', () => {
  beforeEach(() => {
    cy.visit('http://localhost:4200/#about');
  });

  it('validar modal experiencia', () => {
    cy.get('.timeline-item:nth-child(2) [role=button]').scrollIntoView().click({ force: true });
    cy.get('.panel-container').should('be.visible');
    cy.get('body').type('{esc}');
    cy.get('.panel-container').should('not.exist');
  });

  it('validar modal proyectos', () => {
    cy.get('.projects-container .project-card').first().scrollIntoView().click({ force: true });
    cy.get('.modal-sheet').should('be.visible');
    cy.get('html').should('have.class', 'modal-open');
    cy.get('body').type('{rightarrow}{leftarrow}');
    cy.get('body').type('{esc}');
    cy.get('html').should('not.have.class', 'modal-open');
    cy.get('.modal-sheet').should('not.exist');
  });
});
