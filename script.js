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
  const statusBox = document.querySelector('#contactStatus');
  const submitBtn = document.querySelector('#contactSubmitBtn');
  const replyToField = form.querySelector('input[name="_replyto"]');
  const CONTACT_ENDPOINT = 'https://formsubmit.co/ajax/djedjekilan@gmail.com';
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const emailValue = form.querySelector('[name="email"]').value.trim();
    if (replyToField) replyToField.value = emailValue;
    const payload = {};
    new FormData(form).forEach((value, key) => { payload[key] = value; });

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Envoi en cours…';
    statusBox.hidden = true;

    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify(payload)
      });
      let result = {};
      try { result = await response.json(); } catch (error) { /* réponse non JSON */ }
      const ok = response.ok && (result.success === true || result.success === 'true');
      if (!ok) throw new Error(result.message || ('HTTP ' + response.status));

      statusBox.className = 'contact-status success';
      statusBox.textContent = 'Merci, votre message a bien été transmis. DJE GROUPE vous répondra à l’adresse indiquée.';
      statusBox.hidden = false;
      form.reset();
    } catch (error) {
      console.error('Envoi du message impossible :', error);
      statusBox.className = 'contact-status error';
      statusBox.textContent = 'Le message n’a pas pu être envoyé automatiquement. Réessayez ou contactez-nous directement à djedjekilan@gmail.com.';
      statusBox.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
      statusBox.scrollIntoView({behavior: 'smooth', block: 'center'});
      statusBox.focus({preventScroll: true});
    }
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
  const ORDER_ENDPOINT = 'https://formsubmit.co/ajax/djedjekilan@gmail.com';
  const MAIL_FALLBACK = 'mailto:djedjekilan@gmail.com?subject=' + encodeURIComponent('Commande - DJE GROUPE');

  const showStatus = (type, html) => {
    statusBox.className = 'order-status ' + type;
    statusBox.innerHTML = html;
    statusBox.hidden = false;
    statusBox.scrollIntoView({behavior: 'smooth', block: 'center'});
    statusBox.focus({preventScroll: true});
  };
  const escapeHtml = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  orderForm.addEventListener('submit', async (event) => {
    event.preventDefault();               // empêche la redirection vers la page FormSubmit
    if (!orderForm.reportValidity()) return;

    const emailValue = orderForm.querySelector('[name="email"]').value.trim();
    if (replyToField) replyToField.value = emailValue;
    const hiddenEstimate = orderForm.querySelector('[name="Estimation indicative"]');
    if (hiddenEstimate) hiddenEstimate.value = selectedPrice === null ? 'Sur devis' : `${euro(selectedPrice)} (acompte ${euro(selectedPrice/2)} + solde ${euro(selectedPrice/2)})`;

    const payload = {};
    new FormData(orderForm).forEach((value, key) => { payload[key] = value; });
    // Le menu stocke « Nom|Prix » : on n'envoie que le nom de la prestation.
    payload['Prestation demandée'] = String(payload['Prestation demandée'] || '').split('|')[0];

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Envoi en cours…';
    statusBox.hidden = true;

    try {
      const response = await fetch(ORDER_ENDPOINT, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify(payload)
      });
      let result = {};
      try { result = await response.json(); } catch (e) { /* réponse non JSON */ }
      const ok = response.ok && (result.success === true || result.success === 'true');
      if (!ok) throw new Error(result.message || ('HTTP ' + response.status));

      showStatus('success', '<strong>Merci, votre commande a bien été envoyée.</strong><p>Nous avons bien reçu votre demande pour « ' + escapeHtml(payload['Prestation demandée']) + ' ». Nous reviendrons vers vous à l’adresse ' + escapeHtml(emailValue) + ' avec le prix final, le périmètre et le délai, par écrit. Aucun paiement n’a été déclenché.</p>');
      orderForm.reset();
      updateEstimate();
    } catch (error) {
      console.error('Envoi de la commande impossible :', error);
      showStatus('error', '<strong>Votre commande n’a pas pu être envoyée.</strong><p>Vos informations sont toujours dans le formulaire : vous pouvez réessayer. Si le problème persiste, écrivez-nous directement à <a href="' + MAIL_FALLBACK + '">djedjekilan@gmail.com</a> ou appelez le 06 68 78 96 07.</p>');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}
