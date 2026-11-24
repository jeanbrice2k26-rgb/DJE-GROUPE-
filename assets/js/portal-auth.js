import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL,SUPABASE_ANON_KEY,SITE_BASE_URL,isConfigured } from "./portal-config.js";

const form=document.querySelector("#magic-form");
const message=document.querySelector("#form-message");

if(!isConfigured){
  if(message)message.textContent="Espace en préparation. La connexion sera activée après configuration Supabase.";
  form?.querySelector("button")?.setAttribute("disabled","");
}else if(form){
  const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const emailInput=document.querySelector("#email");
    const button=form.querySelector("button");
    const email=emailInput?.value.trim();
    if(!emailInput?.checkValidity()||!email){
      emailInput?.reportValidity();
      return;
    }
    button.disabled=true;
    if(message)message.textContent="Envoi du lien de connexion…";
    try{
      const {error}=await supabase.auth.signInWithOtp({
        email,
        options:{
          // Les comptes clients doivent être provisionnés par l'administrateur.
          // Cela empêche la création publique de profils non autorisés.
          shouldCreateUser:false,
          emailRedirectTo:SITE_BASE_URL+"/espace-client.html"
        }
      });
      if(message)message.textContent=error
        ?"Connexion impossible. Vérifiez que votre compte client est déjà activé ou contactez DJE GROUPE."
        :"Si un compte client actif correspond à cette adresse, un lien de connexion vient d'être envoyé.";
    }catch(error){
      console.error("DJE GROUPE: erreur de demande Magic Link",error);
      if(message)message.textContent="Une erreur inattendue a empêché l'envoi du lien. Réessayez plus tard.";
    }finally{
      button.disabled=false;
    }
  });
}
