// cv-redesign-AC-15
describe('cv-redesign-AC-15 mobile sin overflow horizontal', () => {
  [320, 375, 768].forEach(width => {
    it(`sin overflow horizontal a ${width}px`, () => {
      cy.viewport(width, 812);
      cy.visit('http://localhost:4200/#about');
      const noOverflow = () =>
        cy.window().then(win => {
          expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
        });
      noOverflow();
      ['#experience', '#projects', '#technologies'].forEach(id => {
        cy.get(id).scrollIntoView();
        cy.wait(400);
        noOverflow();
      });
      cy.scrollTo('bottom');
      cy.wait(400);
      noOverflow();
    });
  });
});
