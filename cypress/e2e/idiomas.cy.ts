// cv-redesign-AC-14
describe("validar idiomas", () => {
  beforeEach(() => {
    cy.visit("http://localhost:4200/#about");
    cy.get(".current-flag-img").should("exist");
  });

  it("validar idioma en", () => {
    cy.get(".pill-trigger").click();
    cy.get(".menu-item").contains("en").click();
    cy.get(".current-code").should("have.text", "en");
  });

  it("validar idioma es", () => {
    cy.get(".pill-trigger").click();
    cy.get(".menu-item").contains("en").click();
    cy.get(".pill-trigger").click();
    cy.get(".menu-item").contains("es").click();
    cy.get(".current-code").should("have.text", "es");
  });
});
