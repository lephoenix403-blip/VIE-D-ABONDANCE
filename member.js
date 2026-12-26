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
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("auth-submit").innerHTML = mode === "login" ? "Se connecter <span>→</span>" : "Créer mon compte <span>→</span>";
  showMessage("auth-message", "");
}
$("tab-login").addEventListener("click", () => setMode("login"));
$("tab-signup").addEventListener("click", () => setMode("signup"));

$("auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  const button = $("auth-submit");
  button.disabled = true;
  showMessage("auth-message", "Veuillez patienter…");
  try {
    if (mode === "signup") {
      const display_name = $("display-name").value.trim();
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { display_name }, emailRedirectTo: location.origin + location.pathname }
      });
      if (error) throw error;
      if (!data.session) {
        showMessage("auth-message", "Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse, puis connectez-vous.");
      } else {
        showMessage("auth-message", "Compte créé avec succès.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await renderApp();
    }
  } catch (error) {
    showMessage("auth-message", error.message || "Une erreur est survenue.", true);
  } finally { button.disabled = false; }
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
 {name:"Sonia K.",children:["Mireille A.","David T."]},
 {name:"Yves M.",children:["Paul N."]},
 {name:"Rekha D.",children:[]},
 {name:"Amadou B.",children:["Nadia C.","Jean F."]}
];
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
 $("welcome-line").textContent="Bienvenue, Alex Exemple. Voici un aperçu fictif de votre espace.";
 $("direct-count").textContent="4";
 $("referral-code").textContent="VA-ALEX-001";
 $("joined-date").textContent="15/01/2026";
 $("profile-name").value="Alex Exemple";
 $("referral-link").value=location.origin+location.pathname.replace(/membre\.html$/,"")+"membre.html?ref=VA-ALEX-001";
 $("tree").innerHTML="";
 const root=document.createElement("div"); root.className="tree-node root-node";
 root.innerHTML="<strong>Alex Exemple</strong><small>Vous · Membre principal fictif</small>";
 $("tree").append(root);
 demoMembers.forEach(member=>{
  const branch=document.createElement("div"); branch.className="demo-branch";
  const node=document.createElement("div"); node.className="tree-node";
  const title=document.createElement("strong"); title.textContent=member.name;
  const subtitle=document.createElement("small"); subtitle.textContent="Membre direct fictif";
  node.append(title,subtitle); branch.append(node);
  member.children.forEach(child=>{const leaf=document.createElement("div");leaf.className="tree-leaf";leaf.textContent=child+" · Génération 3";branch.append(leaf);});
  $("tree").append(branch);
 });
 $("logout").textContent="Quitter la démo";
 showMessage("copy-message","Lien fictif : il ne permet pas d'inscrire un vrai membre.");
}
$("demo-access").addEventListener("click",renderDemo);
$("exit-demo").addEventListener("click",exitDemo);

async function renderApp() {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    $("dashboard").classList.add("hidden"); $("auth-panel").classList.remove("hidden"); return;
  }
  demoMode = false;
  $("demo-banner").classList.add("hidden");
  $("logout").textContent = "Déconnexion";
  currentUser = user;
  const { data: profile, error } = await supabase.from("member_profiles").select("user_id,display_name,avatar_url,referral_code,sponsor_id,created_at").eq("user_id", user.id).single();
  if (error) {
    showMessage("auth-message", "Profil indisponible : " + error.message, true);
    return;
  }
  const referralCodeFromUrl = new URLSearchParams(location.search).get("ref");
  if (referralCodeFromUrl && !profile.sponsor_id) {
    const { error: joinError } = await supabase.rpc("join_with_referral", { referral_code_input: referralCodeFromUrl });
    if (joinError) showMessage("profile-message", "Code de parrainage non appliqué : " + joinError.message, true);
    else history.replaceState({}, "", location.pathname);
  }
  const { data: network, error: networkError } = await supabase.rpc("get_my_network", { max_depth: 5 });
  if (networkError) console.warn("Chargement du réseau:", networkError.message);
  const name = profile.display_name || user.email;
  $("welcome-line").textContent = "Bienvenue, " + name + ".";
  $("profile-name").value = profile.display_name || "";
  $("direct-count").textContent = networkError ? "—" : String((network || []).filter((m) => m.depth === 1).length);
  $("referral-code").textContent = profile.referral_code;
  $("joined-date").textContent = new Date(profile.created_at).toLocaleDateString("fr-CA");
  const base = location.origin + location.pathname.replace(/membre\.html$/, "");
  $("referral-link").value = base + "membre.html?ref=" + encodeURIComponent(profile.referral_code);
  const tree = $("tree");
  tree.innerHTML = "";
  const root = document.createElement("div");
  root.className = "tree-node root-node";
  root.innerHTML = "<strong></strong><small>Membre principal</small>";
  root.querySelector("strong").textContent = name;
  tree.append(root);
  (network || []).forEach((member) => {
    const node = document.createElement("div");
    node.className = "tree-node";
    const title = document.createElement("strong"); title.textContent = member.display_name || "Membre";
    const subtitle = document.createElement("small"); subtitle.textContent = "Génération " + (member.depth + 1) + " · " + new Date(member.created_at).toLocaleDateString("fr-CA");
    node.append(title, subtitle); tree.append(node);
  });
  if (!network?.length) {
    const empty = document.createElement("p"); empty.className = "muted"; empty.textContent = "Votre réseau apparaîtra ici lorsque des membres vous rejoindront avec votre lien."; tree.append(empty);
  }
  $("auth-panel").classList.add("hidden"); $("dashboard").classList.remove("hidden");
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (session) renderApp();
});
renderApp();
