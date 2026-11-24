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


setupContactForm();