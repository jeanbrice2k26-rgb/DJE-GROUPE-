const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}
document.querySelectorAll('#year').forEach(el => el.textContent = new Date().getFullYear());

// Formulaire de commande : estimation indicative, sans transmission automatique.
const orderForm = document.querySelector('#orderForm');
if (orderForm) {
  const choice = document.querySelector('#serviceChoice');
  const totalNode = document.querySelector('#totalEstimate');
  const depositNode = document.querySelector('#depositEstimate');
  const balanceNode = document.querySelector('#balanceEstimate');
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

  const updateEstimate = () => {
    const parts = choice.value.split('|');
    const selectedPrice = parts.length > 1 && parts[1] !== '0' ? Number(parts[1]) : null;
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
}