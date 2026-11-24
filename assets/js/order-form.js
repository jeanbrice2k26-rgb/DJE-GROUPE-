import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL,SUPABASE_ANON_KEY,isConfigured } from "./portal-config.js";

const form=document.querySelector("#orderForm");
const status=document.querySelector("#orderStatus");
const submitButton=document.querySelector("#submitBtn");
const EMAIL="djedjekilan@gmail.com";

function showMessage(title,body,isError=false){
  status.replaceChildren();
  status.hidden=false;
  status.classList.toggle("error",isError);
  const heading=document.createElement("strong");
  heading.textContent=title;
  const paragraph=document.createElement("p");
  paragraph.textContent=body;
  status.append(heading,paragraph);
  status.focus();
}

function mailtoFallback(){
  const choice=form.querySelector("#serviceChoice");
  const selected=choice.options[choice.selectedIndex];
  const rows=[
    "Nouvelle demande de commande - DJE GROUPE",
    "",
    "Nom : "+form.querySelector("#clientName").value.trim(),
    "E-mail : "+form.querySelector("#clientEmail").value.trim(),
    "Pays : "+form.querySelector("#country").value.trim(),
    "Prestation : "+(selected?.textContent.trim()||"Non précisée"),
    "Quantité : "+(form.querySelector("#quantity").value||"Non précisée"),
    "Délai : "+(form.querySelector("#deadline").value||"Non précisé"),
    "Estimation indicative : "+(document.querySelector("#totalEstimate")?.textContent||"À confirmer"),
    "",
    "Description :",
    form.querySelector("#projectDetails").value.trim(),
    "",
    "Aucune commande ni paiement n'est confirmé par ce message."
  ];
  const url="mailto:"+EMAIL+"?subject="+encodeURIComponent("Demande de commande - DJE GROUPE")+"&body="+encodeURIComponent(rows.join("\n"));
  showMessage("Votre messagerie va s’ouvrir","Vérifiez le brouillon puis cliquez sur Envoyer. La demande n'est pas transmise tant que vous ne l'avez pas envoyée.");
  window.location.href=url;
}

if(form){
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const honeypot=form.querySelector('[name="_honey"]');
    if(honeypot?.value){showMessage("Demande prise en compte","Merci. Si nécessaire, DJE GROUPE reviendra vers vous.");return;}
    if(!isConfigured){mailtoFallback();return;}
    submitButton.disabled=true;
    submitButton.textContent="Envoi en cours…";
    showMessage("Transmission en cours","Votre demande est en cours d'enregistrement.");
    const choice=form.querySelector("#serviceChoice");
    const selected=choice.options[choice.selectedIndex];
    const quantityValue=form.querySelector("#quantity").value;
    const {error}=await createClient(SUPABASE_URL,SUPABASE_ANON_KEY)
      .from("order_requests")
      .insert({
        full_name:form.querySelector("#clientName").value.trim(),
        email:form.querySelector("#clientEmail").value.trim(),
        country:form.querySelector("#country").value.trim(),
        service:selected?.textContent.trim()||"Autre demande",
        quantity:quantityValue?Number(quantityValue):null,
        desired_deadline:form.querySelector("#deadline").value.trim()||null,
        details:form.querySelector("#projectDetails").value.trim(),
        estimate:document.querySelector("#totalEstimate")?.textContent.trim()||"À confirmer"
      });
    if(error){
      showMessage("La demande n'a pas pu être enregistrée","Veuillez réessayer plus tard ou envoyer votre demande par e-mail à "+EMAIL+".",true);
      submitButton.disabled=false;
      submitButton.textContent="Réessayer";
      return;
    }
    showMessage("Votre demande a bien été reçue","Merci. DJE GROUPE va étudier votre besoin et vous recontacter pour confirmer le prix, le délai et les conditions. Aucun paiement n'est déclenché.");
    form.reset();
    submitButton.textContent="Demande envoyée";
  });
}