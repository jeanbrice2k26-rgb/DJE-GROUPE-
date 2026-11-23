const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}
document.querySelectorAll('#year').forEach(el => el.textContent = new Date().getFullYear());

const form = document.querySelector('#contactForm');
if (form) {
  const replyToField = form.querySelector('input[name="_replyto"]');
  form.addEventListener('submit', () => {
    const emailValue = form.querySelector('[name="email"]').value.trim();
    if (replyToField) replyToField.value = emailValue;
  });
}


// Formulaire de commande : estimation indicative avant envoi au service de formulaire.
const orderForm = document.querySelector('#orderForm');
if (orderForm) {
  const choice = document.querySelector('#serviceChoice');
  const totalNode = document.querySelector('#totalEstimate');
  const depositNode = document.querySelector('#depositEstimate');
  const balanceNode = document.querySelector('#balanceEstimate');
  const replyToField = orderForm.querySelector('input[name="_replyto"]');
  const euro = value => new Intl.NumberFormat('fr-FR', {style:'currency', currency:'EUR'}).format(value);

  // Préselectionne la prestation transmise depuis la page Tarifs.
  const requestedService = new URLSearchParams(window.location.search).get('service');
  if (requestedService) {
    const matchingOption = Array.from(choice.options).find(option => {
      if (!option.value) return false;
      return option.value.split('|')[0].trim().toLocaleLowerCase('fr-FR') === requestedService.trim().toLocaleLowerCase('fr-FR');
    });
    if (matchingOption) choice.value = matchingOption.value;
  }
  let selectedPrice = null;
  const updateEstimate = () => {
    const parts = choice.value.split('|');
    selectedPrice = parts.length > 1 && parts[1] !== '0' ? Number(parts[1]) : null;
    if (selectedPrice !== null && Number.isFinite(selectedPrice)) {
      totalNode.textContent = euro(selectedPrice);
      depositNode.textContent = euro(selectedPrice / 2);
      balanceNode.textContent = euro(selectedPrice / 2);
    } else {
      totalNode.textContent = choice.value ? 'Sur devis' : 'À calculer';
      depositNode.textContent = choice.value ? 'À confirmer' : '—';
      balanceNode.textContent = choice.value ? 'À confirmer' : '—';
    }
  };
  choice.addEventListener('change', updateEstimate);
  updateEstimate();
  const statusBox = document.querySelector('#orderStatus');
  const submitBtn = document.querySelector('#submitBtn');
  orderForm.addEventListener('submit', (event) => {
    if (!orderForm.reportValidity()) {
      event.preventDefault();
      return;
    }

    const emailValue = orderForm.querySelector('[name="email"]').value.trim();
    if (replyToField) replyToField.value = emailValue;
    const hiddenEstimate = orderForm.querySelector('[name="Estimation indicative"]');
    if (hiddenEstimate) hiddenEstimate.value = selectedPrice === null ? 'Sur devis' : `${euro(selectedPrice)} (acompte ${euro(selectedPrice/2)} + solde ${euro(selectedPrice/2)})`;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Transmission sécurisée…';
  });
}
