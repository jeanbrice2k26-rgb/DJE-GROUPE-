import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL,SUPABASE_ANON_KEY,DELIVERY_BUCKET,isConfigured } from "./portal-config.js";

const message=document.querySelector("#portal-message");
const list=document.querySelector("#projects");

function setMessage(text){ if(message) message.textContent=text; }

if(!isConfigured){
  setMessage("Espace en préparation : configuration Supabase requise.");
}else{
  const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  const signout=document.querySelector("#signout");
  signout?.addEventListener("click",async()=>{
    signout.disabled=true;
    const {error}=await supabase.auth.signOut();
    if(error){setMessage("La déconnexion n'a pas abouti. Réessayez.");signout.disabled=false;return;}
    location.href="connexion.html";
  });

  const {data:{session},error:sessionError}=await supabase.auth.getSession();
  if(sessionError){
    setMessage("Impossible de vérifier votre connexion. Rechargez la page.");
  }else if(!session){
    location.href="connexion.html";
  }else{
    const {data:projects,error}=await supabase
      .from("projects")
      .select("id,reference,title,description,instructions,status,delivery_date,created_at,project_files(id,file_name,storage_path,size_bytes)")
      .order("created_at",{ascending:false});

    if(error){
      setMessage("Impossible de charger vos projets. Vérifiez votre connexion puis réessayez.");
    }else if(!projects?.length){
      setMessage("Aucun projet n'est encore associé à cette adresse.");
    }else{
      setMessage("Vos projets sont à jour.");
      for(const p of projects){
        const card=document.createElement("article");
        card.className="project-card";
        const badge=document.createElement("span");
        badge.className="status";
        badge.textContent=({preparation:"En préparation",sent:"Livré",downloaded:"Téléchargé"})[p.status]||p.status;
        const h=document.createElement("h2");
        h.textContent=p.title;
        const ref=document.createElement("p");
        ref.className="reference";
        ref.textContent=p.reference;
        const desc=document.createElement("p");
        desc.textContent=p.description||"";
        const inst=document.createElement("p");
        inst.className="muted";
        inst.textContent=p.instructions||"";
        card.append(badge,ref,h,desc,inst);

        const ul=document.createElement("ul");
        ul.className="file-list";
        for(const f of p.project_files||[]){
          const li=document.createElement("li");
          const btn=document.createElement("button");
          btn.type="button";
          btn.className="file-link";
          btn.textContent="Télécharger — "+f.file_name;
          btn.addEventListener("click",async()=>{
            btn.disabled=true;
            setMessage("Préparation du téléchargement…");
            try{
              // Supabase Storage enforces the private-bucket SELECT policy here.
              // A client cannot mint a signed URL for another client's object.
              const {data,error:signedUrlError}=await supabase.storage
                .from(DELIVERY_BUCKET)
                .createSignedUrl(f.storage_path,300);
              if(signedUrlError||!data?.signedUrl){
                setMessage("Téléchargement refusé ou indisponible. Vérifiez que ce fichier appartient à votre projet.");
                return;
              }

              const {error:logError}=await supabase.from("download_events").insert({
                project_id:p.id,
                file_id:f.id,
                client_id:session.user.id
              });
              if(logError){
                // Do not block a legitimate download because telemetry failed.
                console.warn("DJE GROUPE: échec de journalisation du téléchargement",logError);
                setMessage("Le fichier est prêt. L'historique du téléchargement n'a pas pu être enregistré.");
              }else{
                setMessage("Téléchargement prêt. Le lien expirera dans cinq minutes.");
              }
              location.assign(data.signedUrl);
            }catch(error){
              console.error("DJE GROUPE: erreur de téléchargement",error);
              setMessage("Une erreur inattendue a empêché le téléchargement. Réessayez.");
              btn.disabled=false;
            }
          });
          li.append(btn);
          ul.append(li);
        }
        card.append(ul);

        if(["sent","downloaded"].includes(p.status)){
          const form=document.createElement("form");
          form.className="feedback-form";
          const title=document.createElement("h3");
          title.textContent="Votre avis compte";
          const label=document.createElement("label");
          label.textContent="Votre note";
          const rating=document.createElement("select");
          rating.required=true;
          rating.innerHTML='<option value="">Choisir une note</option><option value="5">★★★★★ — Excellent</option><option value="4">★★★★ — Très bien</option><option value="3">★★★ — Bien</option><option value="2">★★ — À améliorer</option><option value="1">★ — Insuffisant</option>';
          const comment=document.createElement("textarea");
          comment.maxLength=2000;
          comment.rows=3;
          comment.placeholder="Commentaire facultatif";
          const submit=document.createElement("button");
          submit.className="btn secondary";
          submit.textContent="Envoyer mon avis";
          form.append(title,label,rating,comment,submit);
          form.addEventListener("submit",async e=>{
            e.preventDefault();
            if(!rating.value)return;
            submit.disabled=true;
            const {error:feedbackError}=await supabase.from("feedback").insert({
              project_id:p.id,
              client_id:session.user.id,
              rating:Number(rating.value),
              comment:comment.value.trim()||null
            });
            setMessage(feedbackError
              ?"Avis non enregistré : vérifiez que ce projet vous appartient et qu'aucun avis n'a déjà été envoyé."
              :"Merci, votre avis a bien été enregistré.");
            if(!feedbackError)form.remove();
            else submit.disabled=false;
          });
          card.append(form);
        }
        list?.append(card);
      }
    }
  }
}
