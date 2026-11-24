// Formulaires DJE GROUPE : préparation d'un e-mail dans la messagerie du visiteur.
// Aucun envoi automatique : le visiteur doit confirmer lui-même l'envoi dans sa messagerie.
const DJE_EMAIL = 'djedjekilan@gmail.com';
const MAILTO_NOTICE = 'Votre messagerie va s’ouvrir avec votre demande préremplie. Vérifiez les informations puis cliquez sur Envoyer pour transmettre votre message à DJE GROUPE.';

function makeMailto(subject, body) {
  return 'mailto:' + DJE_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}

function showMailNotice(form, mailtoUrl) {
  const status = form.querySelector('[role="status"]');
  if (!status) return;
  status.replaceChildren();
  status.hidden = false;
  const explanation = document.createElement('p');
  explanation.textContent = MAILTO_NOTICE;
  status.appendChild(explanation);
  const fallback = document.createElement('p');
  fallback.textContent = 'Si aucune application de messagerie ne s’ouvre, vérifiez qu’une messagerie est configurée sur votre appareil ou utilisez ce lien : ';
  const link = document.createElement('a');
  link.href = mailtoUrl;
  link.textContent = 'Ouvrir le brouillon d’e-mail';
  fallback.appendChild(link);
  status.appendChild(fallback);
  status.focus();
}

function fieldValue(form, name) {
  const field = form.elements.namedItem(name);
  return field && typeof field.value === 'string' ? field.value.trim() : '';
}

function setupContactForm() {
  const form = document.querySelector('#contactForm');
  if (!form) return;
  let opened = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (opened || !form.reportValidity()) return;
    const name = fieldValue(form, 'Nom');
    const email = fieldValue(form, 'email');
    const subjectText = fieldValue(form, 'Objet') || 'Non précisé';
    const message = fieldValue(form, 'Message');
    const body = [
      'Nouvelle demande de contact - DJE GROUPE',
      '',
      'Nom et prénom : ' + name,
      'Adresse e-mail : ' + email,
      'Sujet : ' + subjectText,
      '',
      'Message :',
      message
    ].join('\n');
    const mailtoUrl = makeMailto('Nouvelle demande de contact - DJE GROUPE', body);
    opened = true;
    showMailNotice(form, mailtoUrl);
    const button = form.querySelector('button[type="submit"]');
    if (button) {
      button.disabled = true;
      button.textContent = 'E-mail préparé';
    }
    window.location.href = mailtoUrl;
  });
}

function setupOrderForm() {
  const form = document.querySelector('#orderForm');
  if (!form) return;
  let opened = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (opened || !form.reportValidity()) return;
    const choice = form.querySelector('#serviceChoice');
    const selectedOption = choice && choice.selectedIndex >= 0 ? choice.options[choice.selectedIndex] : null;
    const estimate = document.querySelector('#totalEstimate')?.textContent.trim() || 'Non disponible';
    const deposit = document.querySelector('#depositEstimate')?.textContent.trim() || 'Non disponible';
    const balance = document.querySelector('#balanceEstimate')?.textContent.trim() || 'Non disponible';
    const rows = [
      'Nouvelle demande de commande - DJE GROUPE',
      '',
      'Nom du client : ' + fieldValue(form, 'Nom du client'),
      'Adresse e-mail : ' + fieldValue(form, 'email'),
      'Pays : ' + fieldValue(form, 'Pays'),
      'Produit ou service choisi : ' + (selectedOption ? selectedOption.textContent.trim() : 'Non précisé'),
      'Quantité / nombre d’éléments : ' + (fieldValue(form, "Nombre d'éléments (si pertinent)") || 'Non précisé'),
      'Date ou délai souhaité : ' + (fieldValue(form, 'Délai souhaité') || 'Non précisé'),
      'Estimation affichée : ' + estimate,
      'Acompte indicatif (50 %) : ' + deposit,
      'Solde indicatif (50 %) : ' + balance,
      '',
      'Options et autres informations renseignées :'
    ];
    const extraFields = new FormData(form);
    for (const [key, value] of extraFields.entries()) {
      if (key === 'Nom du client' || key === 'email' || key === 'Pays' ||
          key === 'Prestation demandée' || key === "Nombre d'éléments (si pertinent)" ||
          key === 'Délai souhaité' || key === 'Description du projet' || key === 'Consentement') continue;
      if (typeof value === 'string' && value.trim()) rows.push(key + ' : ' + value.trim());
    }
    rows.push('', 'Description et informations complémentaires :', fieldValue(form, 'Description du projet'));
    rows.push('', 'Consentement : ' + (form.querySelector('[name="Consentement"]')?.checked ? 'Oui' : 'Non'));
    rows.push('', 'Ce message est une demande de devis/prestation. Aucun achat ni paiement n’est déclenché par ce formulaire.');
    const mailtoUrl = makeMailto('Nouvelle demande de commande - DJE GROUPE', rows.join('\n'));
    opened = true;
    showMailNotice(form, mailtoUrl);
    const button = form.querySelector('button[type="submit"]');
    if (button) {
      button.disabled = true;
      button.textContent = 'E-mail préparé';
    }
    window.location.href = mailtoUrl;
  });
}

setupContactForm();
setupOrderForm();