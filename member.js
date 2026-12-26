import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://qgjrlomizfrjchgaoycb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_rYgvRCGrVdq9AvC4X1Lv3A_HIQM2djb";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();
let mode = "login";
let currentUser = null;
let demoMode = false;

function showMessage(id, message, isError = false) {
  const el = $(id); el.textContent = message; el.style.color = isError ? "#b34343" : "#438d70";
}
function setMode(next) {
  mode = next;
  $("tab-login").classList.toggle("active", mode === "login");
  $("tab-signup").classList.toggle("active", mode === "signup");
  $("name-label").classList.toggle("hidden", mode !== "signup");
  $("display-name").classList.toggle("hidden", mode !== "signup");
  $("display-name").required = mode === "signup";
  $("email-label").classList.toggle("hidden", mode !== "signup");
  $("email").classList.toggle("hidden", mode !== "signup");
  $("email").required = mode === "signup";
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("auth-submit").innerHTML = mode === "login" ? "Se connecter <span>→</span>" : "Créer mon compte <span>→</span>";
  showMessage("auth-message", "");
}
$("forgot-password").addEventListener("click", async () => {
  $("email-label").classList.remove("hidden");
  $("email").classList.remove("hidden");
  $("email").required = true;
  const email = $("email").value.trim();
  if (!email) return showMessage("auth-message", "Saisissez votre adresse e-mail pour recevoir le lien de récupération.", true);
  const button = $("forgot-password");
  button.disabled = true;
  showMessage("auth-message", "Envoi de la demande de réinitialisation…");
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: location.origin + location.pathname
    });
    if (error) throw error;
    showMessage("auth-message", "Si cette adresse correspond à un compte, un e-mail de réinitialisation vient d’être demandé. Vérifiez aussi les courriers indésirables.");
  } catch (error) {
    showMessage("auth-message", error.message || "Impossible d’envoyer la demande.", true);
  } finally { button.disabled = false; }
});

$("reset-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = $("new-password").value;
  if (password.length < 8) return showMessage("reset-message", "Le mot de passe doit contenir au moins 8 caractères.", true);
  const button = $("reset-submit");
  button.disabled = true;
  showMessage("reset-message", "Mise à jour du mot de passe…");
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    $("reset-form").classList.add("hidden");
    $("auth-form").classList.remove("hidden");
    $("forgot-password").classList.remove("hidden");
    $("new-password").value = "";
    showMessage("auth-message", "Mot de passe modifié. Vous pouvez maintenant vous connecter.");
    history.replaceState({}, "", location.pathname);
  } catch (error) {
    showMessage("reset-message", error.message || "Impossible de modifier le mot de passe.", true);
  } finally { button.disabled = false; }
});

$("tab-login").addEventListener("click", () => setMode("login"));
$("tab-signup").addEventListener("click", () => setMode("signup"));

$("auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("username").value.trim().toLowerCase();
  const email = $("email").value.trim();
  const password = $("password").value;
  const button = $("auth-submit");
  button.disabled = true;
  showMessage("auth-message", "Veuillez patienter…");
  try {
    const action = mode === "signup" ? "register" : "login";
    const payload = { action, username, password };
    if (mode === "signup") {
      payload.email = email;
      payload.display_name = $("display-name").value.trim();
    }
    const { data, error } = await supabase.functions.invoke("username-auth", { body: payload });
    if (error) {
      let detail = data?.error;
      if (!detail && error.context && typeof error.context.json === "function") {
        try { const body = await error.context.json(); detail = body?.error || body?.message; } catch {}
      }
      throw new Error(detail || error.message || "Le serveur a refusé la demande. Vérifiez le username et le mot de passe.");
    }
    if (data?.error) throw new Error(data.error);
    if (!data?.access_token || !data?.refresh_token) {
      showMessage("auth-message", data?.username
        ? "Compte créé et activé. Connectez-vous avec votre nom d'utilisateur et votre mot de passe."
        : "La session n'a pas pu être ouverte. Réessayez.", true);
      return;
    }
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token
    });
    if (sessionError) throw sessionError;
    await renderApp();
    showMessage("auth-message", mode === "signup" ? "Compte créé et activé. Bienvenue !" : "");
  } catch (error) {
    showMessage("auth-message", error.message || "Une erreur est survenue.", true);
  } finally { button.disabled = false; }
});

document.querySelectorAll("[data-toggle-password]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.togglePassword);
    if (!input) return;
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    button.setAttribute("aria-label", reveal ? "Masquer le mot de passe" : "Afficher le mot de passe");
    button.setAttribute("aria-pressed", String(reveal));
    button.innerHTML = reveal
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 4.5 10 7-.4 1.1-1.4 2.5-2.8 3.7M6.2 6.2C3.8 7.7 2.4 10.2 2 12c1 2.5 5 7 10 7 1 0 2-.2 2.9-.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zm10-3a3 3 0 100 6 3 3 0 000-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  });
});

$("logout").addEventListener("click", async () => {
  if (demoMode) { exitDemo(); return; }
  await supabase.auth.signOut();
  currentUser = null;
  $("dashboard").classList.add("hidden");
  $("auth-panel").classList.remove("hidden");
});

$("copy-link").addEventListener("click", async () => {
  const value = $("referral-link").value;
  if (demoMode) return showMessage("copy-message", "Ce lien est fictif et ne permet pas d’inscrire un membre.");
  try { await navigator.clipboard.writeText(value); showMessage("copy-message", "Lien copié."); }
  catch { $("referral-link").select(); showMessage("copy-message", "Copiez le lien sélectionné.", true); }
});

$("save-profile").addEventListener("click", async () => {
  if (demoMode) return showMessage("profile-message", "La modification du profil est désactivée en démonstration.");
  const display_name = $("profile-name").value.trim();
  if (!display_name) return showMessage("profile-message", "Le nom ne peut pas être vide.", true);
  const { error } = await supabase.from("member_profiles").update({ display_name }).eq("user_id", currentUser.id);
  if (error) return showMessage("profile-message", error.message, true);
  $("welcome-line").textContent = "Bienvenue, " + display_name + ".";
  showMessage("profile-message", "Profil enregistré.");
});



const demoMembers = [
 {user_id:"demo-l",binary_parent_id:"demo-root",binary_position:"left",display_name:"Sonia K.",depth:1},
 {user_id:"demo-r",binary_parent_id:"demo-root",binary_position:"right",display_name:"Yves M.",depth:1},
 {user_id:"demo-ll",binary_parent_id:"demo-l",binary_position:"left",display_name:"Mireille A.",depth:2},
 {user_id:"demo-lr",binary_parent_id:"demo-l",binary_position:"right",display_name:"David T.",depth:2},
 {user_id:"demo-rl",binary_parent_id:"demo-r",binary_position:"left",display_name:"Paul N.",depth:2},
 {user_id:"demo-lll",binary_parent_id:"demo-ll",binary_position:"left",display_name:"Nadia C.",depth:3},
 {user_id:"demo-rr",binary_parent_id:"demo-r",binary_position:"right",display_name:"Amadou B.",depth:2}
];
function makeBinaryTree(rootId, rootName, members) {
 const byId = new Map(members.map(m => [m.user_id, {...m, children:[]} ]));
 for (const m of byId.values()) {
   const parent = byId.get(m.binary_parent_id);
   if (parent) parent.children.push(m);
 }
 const root = {user_id:rootId,display_name:rootName,children:[]};
 for (const m of byId.values()) if (m.binary_parent_id === rootId) root.children.push(m);
 const order = n => n.children.sort((x,y) => (x.binary_position === "left" ? 0 : 1) - (y.binary_position === "left" ? 0 : 1));
 for (const n of byId.values()) order(n);
 order(root);
 return root;
}
function renderBinaryNode(member, depth=0) {
 const wrap=document.createElement("div"); wrap.className="binary-node";
 const card=document.createElement("div"); card.className="binary-member-card"+(depth===0?" binary-root-card":"");
 const avatar=document.createElement("span"); avatar.className="binary-avatar"; avatar.textContent=(member.display_name||"M").split(/\\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase();
 const name=document.createElement("strong"); name.textContent=member.display_name||"Membre";
 const meta=document.createElement("small"); meta.textContent=depth===0?"VOTRE POSITION":("GÉNÉRATION "+depth+" · "+(member.binary_position==="left"?"GAUCHE":"DROITE"));
 card.append(avatar,name,meta); wrap.append(card);
 if(depth<4){
  const children=document.createElement("div"); children.className="binary-children";
  for(const side of ["left","right"]){
   const child=(member.children||[]).find(x=>x.binary_position===side);
   if(child) children.append(renderBinaryNode(child,depth+1));
   else {
    const empty=document.createElement("div"); empty.className="binary-node binary-empty-slot "+side;
    const plus=document.createElement("span"); plus.textContent="+";
    const label=document.createElement("small"); label.textContent=side==="left"?"POSITION GAUCHE LIBRE":"POSITION DROITE LIBRE";
    empty.append(plus,label); children.append(empty);
   }
  }
  wrap.append(children);
 }
 return wrap;
}
function updateBinaryStats(root,members) {
 const byId=new Map(members.map(m=>[m.user_id,m]));
 let left=0,right=0;
 for(const m of members){
  let cur=m, guard=0;
  while(cur && cur.binary_parent_id!==root.user_id && guard++<20) cur=byId.get(cur.binary_parent_id);
  if(cur?.binary_position==="left") left++;
  else if(cur?.binary_position==="right") right++;
 }
 $("total-count").textContent=String(members.length);
 $("left-count").textContent=String(left);
 $("right-count").textContent=String(right);

}
function displayBinaryTree(rootId,rootName,members){
 const root=makeBinaryTree(rootId,rootName,members);
 updateBinaryStats({user_id:rootId},members);
 const tree=$("tree"); tree.innerHTML="";
 tree.append(renderBinaryNode(root,0));
}
function exitDemo(){
 demoMode=false;
 $("demo-banner").classList.add("hidden");
 $("dashboard").classList.add("hidden");
 $("auth-panel").classList.remove("hidden");
 $("logout").textContent="Déconnexion";
}
function renderDemo(){
 demoMode=true; currentUser=null;
 $("auth-panel").classList.add("hidden");
 $("dashboard").classList.remove("hidden");
 $("demo-banner").classList.remove("hidden");
 $("welcome-line").textContent="Bienvenue, Alex Exemple. Voici un aperçu fictif de votre réseau.";
 $("sidebar-name").textContent="Alex Exemple"; $("topbar-name").textContent="Alex Exemple";
 $("referral-code").textContent="VA-ALEX-001";
 $("joined-date").textContent="15/01/2026";
 $("profile-name").value="Alex Exemple";
 $("referral-link").value=location.origin+location.pathname+"?ref=VA-ALEX-001";
 displayBinaryTree("demo-root","Alex Exemple",demoMembers);
 $("logout").textContent="Quitter la démo";
 showMessage("copy-message","Lien fictif : il ne permet pas d'inscrire un vrai membre.");
}
$("demo-access").addEventListener("click",renderDemo);
$("exit-demo").addEventListener("click",exitDemo);

async function renderApp() {
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user){$("dashboard").classList.add("hidden");$("auth-panel").classList.remove("hidden");return;}
 demoMode=false; $("demo-banner").classList.add("hidden"); $("logout").textContent="Déconnexion"; currentUser=user;
 const {data:profile,error}=await supabase.from("member_profiles").select("user_id,display_name,avatar_url,referral_code,sponsor_id,created_at").eq("user_id",user.id).single();
 if(error){showMessage("auth-message","Profil indisponible : "+error.message,true);return;}
 const referralCodeFromUrl=new URLSearchParams(location.search).get("ref");
 if(referralCodeFromUrl&&!profile.sponsor_id){
  const {error:joinError}=await supabase.rpc("join_with_referral",{referral_code_input:referralCodeFromUrl});
  if(joinError) showMessage("profile-message","Code de parrainage non appliqué : "+joinError.message,true);
  else history.replaceState({},"",location.pathname);
 }
 const {data:network,error:networkError}=await supabase.rpc("get_my_binary_tree",{max_depth:5});
 if(networkError) console.warn("Chargement du réseau binaire:",networkError.message);
 const name=profile.display_name||user.email||"Membre";
 $("welcome-line").textContent="Bienvenue, "+name+".";
 $("sidebar-name").textContent=name; $("topbar-name").textContent=name;
 $("profile-name").value=profile.display_name||"";
 $("referral-code").textContent=profile.referral_code||"—";
 $("joined-date").textContent=new Date(profile.created_at).toLocaleDateString("fr-CA");
 $("referral-link").value=location.origin+location.pathname+"?ref="+encodeURIComponent(profile.referral_code);
 if(networkError){$("tree").textContent="Impossible de charger le réseau : "+networkError.message;}
 else displayBinaryTree(user.id,name,network||[]);
 $("auth-panel").classList.add("hidden"); $("dashboard").classList.remove("hidden");
}
supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    $("auth-form").classList.add("hidden");
    $("forgot-password").classList.add("hidden");
    $("reset-form").classList.remove("hidden");
    showMessage("reset-message", "Choisissez un nouveau mot de passe.");
  }
});
renderApp().catch(error => showMessage("auth-message", error.message || "Impossible de charger votre espace.", true));
