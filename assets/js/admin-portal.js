import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL,SUPABASE_ANON_KEY,DELIVERY_BUCKET,isConfigured } from "./portal-config.js";
const message=document.querySelector("#admin-message"),content=document.querySelector("#admin-content");
if(!isConfigured) message.textContent="Configuration Supabase requise. Aucun accès administrateur n'est ouvert.";
else {
 const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 document.querySelector("#signout").addEventListener("click",async()=>{await supabase.auth.signOut();location.href="connexion.html";});
 const {data:{session}}=await supabase.auth.getSession();
 if(!session) location.href="connexion.html";
 else {
  const {data:profile}=await supabase.from("profiles").select("role").eq("id",session.user.id).maybeSingle();
  if(profile?.role!=="admin") message.textContent="Accès refusé : droits administrateur requis.";
  else {
   message.textContent="Accès administrateur confirmé.";content.hidden=false;
   const clientSelect=document.querySelector("#client-id"),projectSelect=document.querySelector("#upload-project");
   const {data:clients,error:clientsError}=await supabase.from("profiles").select("id,email,full_name").eq("role","client").order("email");
   if(clientsError) message.textContent="Impossible de charger les clients.";
   else for(const client of clients||[]){const option=document.createElement("option");option.value=client.id;option.textContent=(client.full_name||client.email)+" — "+client.email;clientSelect.append(option);}
   document.querySelector("#project-form").addEventListener("submit",async event=>{
    event.preventDefault();const button=event.currentTarget.querySelector("button");button.disabled=true;
    const {error}=await supabase.from("projects").insert({client_id:clientSelect.value,title:document.querySelector("#project-title").value.trim(),description:document.querySelector("#project-description").value.trim(),instructions:document.querySelector("#project-instructions").value.trim()});
    message.textContent=error?"Création impossible. Vérifiez les champs et les droits.":"Projet créé.";button.disabled=false;if(!error)event.currentTarget.reset();await loadProjects();
   });
   const allowedTypes=new Set(["application/pdf","image/png","image/jpeg","image/webp","application/zip","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]);
   document.querySelector("#upload-form").addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector("button[type=submit]"),projectId=projectSelect.value,file=document.querySelector("#delivery-file").files[0];
    if(!projectId||!file)return;
    if(file.size>52428800){message.textContent="Fichier trop volumineux : la limite est de 50 Mo.";return;}
    if(!allowedTypes.has(file.type)){message.textContent="Format de fichier non autorisé.";return;}
    button.disabled=true;message.textContent="Envoi du fichier en cours…";
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]+/g,"_").slice(-120),storagePath=projectId+"/"+crypto.randomUUID()+"-"+safeName;
    const {error:uploadError}=await supabase.storage.from(DELIVERY_BUCKET).upload(storagePath,file,{upsert:false,contentType:file.type});
    if(uploadError){message.textContent="Échec du dépôt. Vérifiez le format, la taille et les droits Storage.";button.disabled=false;return;}
    const {error:metadataError}=await supabase.from("project_files").insert({project_id:projectId,storage_path:storagePath,file_name:file.name,content_type:file.type,size_bytes:file.size});
    if(metadataError){await supabase.storage.from(DELIVERY_BUCKET).remove([storagePath]);message.textContent="Le fichier n'a pas pu être associé au projet. Le dépôt a été annulé.";}
    else {message.textContent="Fichier ajouté au projet. Le client pourra le consulter après connexion.";form.reset();await loadProjects();}
    button.disabled=false;
   });
   async function loadProjects(){
    const target=document.querySelector("#admin-projects");target.replaceChildren();projectSelect.replaceChildren();
    const defaultOption=document.createElement("option");defaultOption.value="";defaultOption.textContent="Choisir un projet";projectSelect.append(defaultOption);
    const {data:projects,error}=await supabase.from("projects").select("id,reference,title,status,profiles(email)").order("created_at",{ascending:false});
    if(error){target.textContent="Chargement impossible.";return;}
    for(const project of projects||[]){
     const uploadOption=document.createElement("option");uploadOption.value=project.id;uploadOption.textContent=project.reference+" — "+project.title;projectSelect.append(uploadOption);
     const row=document.createElement("article");row.className="admin-row";const info=document.createElement("div"),title=document.createElement("strong"),meta=document.createElement("p");
     title.textContent=project.title;meta.textContent=project.reference+" · "+(project.profiles?.email||"Client")+" · "+project.status;info.append(title,meta);
     const status=document.createElement("select");
     for(const [value,label] of [["preparation","En préparation"],["sent","Livré"],["downloaded","Téléchargé"]]){const option=document.createElement("option");option.value=value;option.textContent=label;status.append(option);}
     status.value=project.status;status.addEventListener("change",async()=>{const {error:updateError}=await supabase.from("projects").update({status:status.value,delivery_date:status.value==="sent"?new Date().toISOString():null}).eq("id",project.id);message.textContent=updateError?"Mise à jour refusée.":"Statut mis à jour.";});
     row.append(info,status);target.append(row);
    }
   }
   async function loadOrders(){
    const target=document.querySelector("#admin-orders");target.replaceChildren();
    const {data:orders,error}=await supabase.from("order_requests").select("id,full_name,email,country,service,details,estimate,status,created_at").order("created_at",{ascending:false});
    if(error){target.textContent="Impossible de charger les demandes.";return;}
    if(!orders?.length){target.textContent="Aucune demande reçue pour le moment.";return;}
    for(const order of orders){
     const article=document.createElement("article");article.className="admin-row";
     const info=document.createElement("div"),title=document.createElement("strong"),meta=document.createElement("p"),details=document.createElement("p");
     title.textContent=order.full_name+" — "+order.service;
     meta.textContent=order.email+" · "+order.country+" · "+order.estimate+" · "+new Date(order.created_at).toLocaleString("fr-FR");
     details.textContent=order.details;
     info.append(title,meta,details);
     const status=document.createElement("select");
     for(const [value,label] of [["new","Nouvelle"],["reviewed","Étudiée"],["accepted","Acceptée"],["in_progress","En cours"],["delivered","Livrée"],["declined","Refusée"]]){
      const option=document.createElement("option");option.value=value;option.textContent=label;status.append(option);
     }
     status.value=order.status;
     status.addEventListener("change",async()=>{
      const {error:updateError}=await supabase.from("order_requests").update({status:status.value}).eq("id",order.id);
      message.textContent=updateError?"Impossible de modifier le statut de cette demande.":"Statut de la demande mis à jour.";
     });
     article.append(info,status);target.append(article);
    }
   }
   async function loadFeedback(){
    const target=document.querySelector("#admin-feedback"),summary=document.querySelector("#feedback-summary");target.replaceChildren();
    const {data:reviews,error}=await supabase.from("feedback").select("rating,comment,created_at,projects(title,reference),profiles(email)").order("created_at",{ascending:false});
    if(error){summary.textContent="Les avis ne peuvent pas être chargés pour le moment.";return;}
    if(!reviews?.length){summary.textContent="Aucun avis client reçu pour le moment.";return;}
    const average=reviews.reduce((sum,review)=>sum+review.rating,0)/reviews.length;summary.textContent=reviews.length+" avis · moyenne de "+average.toFixed(1).replace(".",",")+"/5";
    for(const review of reviews){
     const article=document.createElement("article");article.className="admin-row";const info=document.createElement("div"),title=document.createElement("strong"),details=document.createElement("p"),comment=document.createElement("p");
     title.textContent="★".repeat(review.rating)+"☆".repeat(5-review.rating)+" — "+(review.projects?.title||"Projet");details.textContent=(review.profiles?.email||"Client")+" · "+(review.projects?.reference||"");comment.textContent=review.comment||"Aucun commentaire.";info.append(title,details,comment);article.append(info);target.append(article);
    }
   }
   await loadProjects();await loadOrders();await loadFeedback();
  }
 }
}