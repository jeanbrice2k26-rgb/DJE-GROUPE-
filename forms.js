// Fiabilité des formulaires DJE GROUPE : validation, Reply-To et anti-double-clic.
document.querySelectorAll('#contactForm, #orderForm').forEach(form => {
  let submitting = false;
  const button = form.querySelector('button[type="submit"]');
  const email = form.querySelector('input[name="email"]');
  const replyTo = form.querySelector('input[name="_replyto"]');

  form.addEventListener('submit', event => {
    if (!form.reportValidity()) {
      event.preventDefault();
      return;
    }

    if (submitting) {
      event.preventDefault();
      return;
    }

    submitting = true;
    if (email && replyTo) replyTo.value = email.value.trim();

    if (button) {
      button.disabled = true;
      button.textContent = 'Envoi en cours…';
      button.setAttribute('aria-disabled', 'true');
    }
  });
});

// La page de confirmation adapte son texte au formulaire qui l'a appelée.
const confirmationTitle = document.querySelector('#confirmationTitle');
const confirmationMessage = document.querySelector('#confirmationMessage');

if (confirmationTitle && confirmationMessage) {
  const type = new URLSearchParams(window.location.search).get('type');

  if (type === 'contact') {
    confirmationTitle.textContent = 'Merci pour votre message.';
    confirmationMessage.textContent = 'Votre formulaire de contact a été accepté pour transmission par notre prestataire. DJE GROUPE pourra vous répondre à l’adresse e-mail que vous avez indiquée.';
  } else if (type === 'commande') {
    confirmationTitle.textContent = 'Merci pour votre demande de commande.';
    confirmationMessage.textContent = 'Votre demande de prestation a été acceptée pour transmission par notre prestataire. DJE GROUPE étudiera votre besoin et vous répondra par e-mail avec les précisions nécessaires. Aucun paiement n’a été effectué.';
  }
}
