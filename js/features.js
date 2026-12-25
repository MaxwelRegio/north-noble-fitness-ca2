/*Thiago Gomes de Souza
x26106655
File for UX on:
- About page cards*/

// TGS: Each button shows or hides the panel named in its aria-controls.
const coachToggle = document.querySelectorAll('.coach-toggle');

coachToggle.forEach(function (btn) {
  const panel = document.getElementById(btn.getAttribute('aria-controls'));
  if (!panel) return; //Skip function if there are no panels on the page

  btn.addEventListener('click', function () {
    const isOpen = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!isOpen));
    panel.hidden = isOpen;
  });
});