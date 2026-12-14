/**
 * Combat Tags: tags that tell the players what kind of fight this is (Cunning, Ruthless, Boss, Minion, Lair...).
 *
 * - Each creature (actor) can carry its own tags. A combat gathers the tags of every creature in it,
 *   and the GM can add or take away tags for that one combat.
 * - The players do not see them until initiative is rolled (or the combat starts, or the GM shows them):
 *   then a banner shows them to everyone, a chat card lists them, and they stay on the combat tracker.
 * - Some tags cannot go together (Idiotic and Cunning, Merciful and Ruthless...): the pickers grey them out.
 * - Initiative Flux can reroll everyone's initiative at the start of each round.
 */
const MOD = "combat-tags";
const loc = (key, data) => (data ? game.i18n.format(`COMBATTAGS.${key}`, data) : game.i18n.localize(`COMBATTAGS.${key}`));
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** The tags a new world starts with. The GM can change them all (Configure Settings > Combat Tags > Edit tags). */
const DEFAULT_TAGS = [
  { id: "idiotic", name: "Idiotic", group: "tactics", icon: "fa-solid fa-face-dizzy", text: "The enemy is played in a suboptimal way when it comes to maximizing its turns during combat.", excludes: ["cunning", "mastermind"] },
  { id: "merciful", name: "Merciful", group: "intent", icon: "fa-solid fa-hand-holding-heart", text: "The enemy actively tries not to kill you during combat.", excludes: ["ruthless", "bloodlust"] },
  { id: "cunning", name: "Cunning", group: "tactics", icon: "fa-solid fa-chess-knight", text: "This enemy makes very few purposeful mistakes by the DM during combat. Additionally this enemy will try to use the environment and assess the abilities of the player characters.", excludes: ["idiotic", "mastermind"] },
  { id: "ruthless", name: "Ruthless", group: "intent", icon: "fa-solid fa-skull", text: "The enemy will actively attempt to execute and finish off player characters even after they have been downed.", excludes: ["merciful", "bloodlust"] },
  { id: "lair", name: "Lair", group: "battlefield", icon: "fa-solid fa-dungeon", text: "The environment/lair itself participates in the encounter through special effects.", excludes: [] },
  { id: "destroyer", name: "Destroyer", group: "abilities", icon: "fa-solid fa-hammer", text: "Can destroy magic items or other important equipment.", excludes: [] },
  { id: "combo", name: "Combo", group: "abilities", icon: "fa-solid fa-link", text: "The creature's abilities are designed to synergize with one another and can create combinations.", excludes: ["cascading"] },
  { id: "flux", name: "Initiative Flux", group: "initiative", icon: "fa-solid fa-shuffle", text: "You reroll for initiative at the start of each round.", excludes: [] },
  { id: "initiator", name: "Initiator", group: "initiative", icon: "fa-solid fa-forward-fast", text: "The enemy in combat has the ability to alter its initiative.", excludes: [] },
  { id: "mastermind", name: "Master Mind", group: "tactics", icon: "fa-solid fa-brain", text: "This enemy is allowed to use the full extent of the DM's knowledge of the game. Additionally this enemy will try to use the environment and assess the abilities of the player characters.", excludes: ["cunning", "idiotic"] },
  { id: "bloodlust", name: "Bloodlust", group: "intent", icon: "fa-solid fa-droplet", text: "The monster will prioritize securing a character's permanent death, even if doing so results in a massive tactical detriment to itself.", excludes: ["ruthless", "merciful"] },
  { id: "humiliation", name: "Humiliation", group: "intent", icon: "fa-solid fa-mask", text: "Has the explicit intent to excessively harm, mutilate, or permanently alter a character in a way that visually or mechanically persists beyond physical death.", excludes: [] },
  { id: "cascading", name: "Cascading Combo", group: "abilities", icon: "fa-solid fa-angles-up", text: "The creature's abilities are designed to synergize with one another and can create combinations that become exponentially more powerful the longer the combat goes on.", excludes: ["combo"] },
  { id: "player", name: "Player", group: "abilities", icon: "fa-solid fa-user-group", text: "This combat has creatures that have features that are similar or are exactly the same as options that players choose during character creation.", excludes: [] },
  { id: "mana", name: "Mana Adept", group: "abilities", icon: "fa-solid fa-wand-sparkles", text: "This combat has creatures that use mana as a resource.", excludes: [] },
  { id: "stamina", name: "Stamina Adept", group: "abilities", icon: "fa-solid fa-person-running", text: "This combat has creatures that use stamina as a resource.", excludes: [] },
  { id: "boss", name: "Boss", group: "foes", icon: "fa-solid fa-crown", text: "This combat has creatures that are considered a boss using reaction points and or Round Actions.", excludes: [] },
  { id: "minion", name: "Minion", group: "foes", icon: "fa-solid fa-users", text: "This combat has creatures that are considered a minion. Minions are easier to kill.", excludes: [] }
];

/**
 * D&D 5e has no stamina, mana or action points: in a 5e world these tags speak its language instead
 * (Mana Adept is Spellcaster, Stamina Adept is Recharge, Boss means legendary actions...).
 * A tag the GM has renamed or reworded keeps the GM's words.
 */
const DND5E_WORDING = {
  lair: { text: "The lair itself takes part in the encounter: lair actions, regional effects or hazards." },
  initiator: { text: "The enemy can change its place in the initiative order, or act outside it." },
  player: { text: "This combat has creatures with features similar or identical to the options players choose for their characters (class features, feats, spells)." },
  mana: { name: "Spellcaster", text: "This combat has creatures that cast spells: expect spell slots, concentration and spells that can be countered." },
  stamina: { name: "Recharge", icon: "fa-solid fa-battery-half", text: "This combat has creatures with powerful abilities that come back on a recharge roll (Recharge 5–6) or can be used only a few times a day." },
  boss: { text: "This combat has a boss: a creature with Legendary Actions, Legendary Resistance or Lair Actions." },
  minion: { text: "This combat has creatures that are considered minions: they go down easily." }
};
const isDnd5e = () => game.system?.id === "dnd5e";
/** The default tags for this world's system. */
function defaultTags() {
  const tags = foundry.utils.deepClone(DEFAULT_TAGS);
  if (isDnd5e()) for (const t of tags) Object.assign(t, DND5E_WORDING[t.id] ?? {});
  return tags;
}
/** A default tag still in its DC20 wording (not changed by the GM): in a 5e world, show the 5e wording. */
function localWording(t) {
  const w = isDnd5e() && DND5E_WORDING[t.id], dc20 = DEFAULT_TAGS.find(d => d.id === t.id);
  if (!w || !dc20) return t;
  if (t.name === dc20.name && w.name) t.name = w.name;
  if (t.text === dc20.text && w.text) t.text = w.text;
  if (t.icon === dc20.icon && w.icon) t.icon = w.icon;
  return t;
}

/** The groups the tags are shown in, in this order. A tag with no group (or an unknown one) goes in "Other". */
const GROUPS = [
  { id: "tactics", color: "#5b8def" },     // how cleverly the enemy fights
  { id: "intent", color: "#d9534f" },      // what it does to downed characters
  { id: "abilities", color: "#a66bd6" },   // what its abilities are like
  { id: "initiative", color: "#e0a030" },
  { id: "foes", color: "#3fae7a" },        // boss, minions
  { id: "battlefield", color: "#8d7b62" },
  { id: "other", color: "#888888" }
];
const groupName = id => loc(`Group.${id}`);
const groupColor = id => (GROUPS.find(g => g.id === id) ?? GROUPS.at(-1)).color;

// ---------------------------------------------------------------- the tags

/** Every tag, in the GM's order. Exclusions are made two-way, so a tag only has to name the other once. */
function allTags() {
  const list = foundry.utils.deepClone(game.settings.get(MOD, "tags") ?? defaultTags()).filter(t => t?.id).map(localWording);
  const byId = new Map(list.map(t => [t.id, t]));
  const defaults = new Map(DEFAULT_TAGS.map(t => [t.id, t]));
  for (const t of list) {
    t.excludes = (t.excludes ?? []).filter(id => byId.has(id) && id !== t.id); t.icon ||= "fa-solid fa-tag";
    t.group ||= defaults.get(t.id)?.group ?? "other"; // (tags saved before there were groups)
    if (!GROUPS.some(g => g.id === t.group)) t.group = "other";
  }
  for (const t of list) for (const id of t.excludes) { const o = byId.get(id); if (!o.excludes.includes(t.id)) o.excludes.push(t.id); }
  return list;
}
/** Tags sorted into their groups: [{ id, name, color, tags }], empty groups left out. */
function grouped(tags) {
  return GROUPS.map(g => ({ id: g.id, name: groupName(g.id), color: g.color, tags: tags.filter(t => t.group === g.id) })).filter(g => g.tags.length);
}
const tagMap = () => new Map(allTags().map(t => [t.id, t]));

/** The tags a creature carries. */
const actorTags = actor => [...(actor?.getFlag(MOD, "tags") ?? [])];

/** The tags gathered from the creatures in a combat (before the GM's changes for this combat). */
function gatheredTags(combat) {
  const ids = new Set();
  for (const c of combat?.combatants ?? []) for (const id of actorTags(c.actor)) ids.add(id);
  return ids;
}

/** A combat's tags: gathered from its creatures, plus the ones the GM added, less the ones the GM took away. Returns tag objects in order. */
function combatTags(combat) {
  if (!combat) return [];
  const ids = gatheredTags(combat), added = combat.getFlag(MOD, "added") ?? [], removed = combat.getFlag(MOD, "removed") ?? [];
  for (const id of added) ids.add(id);
  for (const id of removed) ids.delete(id);
  return allTags().filter(t => ids.has(t.id));
}

/** Pairs of tags in this combat that should not go together. */
function conflicts(tags) {
  const ids = new Set(tags.map(t => t.id)), out = [];
  for (const t of tags) for (const x of t.excludes) if (ids.has(x) && t.id < x) out.push([t.id, x]);
  return out;
}

const isRevealed = combat => !!combat?.getFlag(MOD, "revealed");

// ---------------------------------------------------------------- choosing tags

/**
 * A dialog of every tag, the chosen ones ticked. Ticking a tag greys out the tags it cannot go with.
 * Resolves to the chosen ids, or null if cancelled.
 */
async function pickTags(title, chosen, hint = "") {
  const tags = allTags(), set = new Set(chosen);
  const rows = grouped(tags).map(g => `<fieldset class="ct-pick-group" style="--ct-group:${g.color}"><legend>${esc(g.name)}</legend><div class="ct-picker">${g.tags.map(t => `
    <label class="ct-pick" data-id="${esc(t.id)}" data-excludes="${esc(t.excludes.join(" "))}" data-tooltip="${esc(t.text)}">
      <input type="checkbox" name="${esc(t.id)}" ${set.has(t.id) ? "checked" : ""}>
      <i class="${esc(t.icon)}"></i><span>${esc(t.name)}</span>
    </label>`).join("")}</div></fieldset>`).join("");
  const content = `${hint ? `<p class="hint">${esc(hint)}</p>` : ""}${rows}`;
  const sync = root => {
    const on = new Set([...root.querySelectorAll(".ct-pick input:checked")].map(i => i.name));
    for (const lab of root.querySelectorAll(".ct-pick")) {
      const input = lab.querySelector("input"), blocked = !input.checked && lab.dataset.excludes.split(" ").some(x => on.has(x));
      input.disabled = blocked; lab.classList.toggle("blocked", blocked);
    }
  };
  return foundry.applications.api.DialogV2.wait({
    window: { title, icon: "fa-solid fa-tags" }, classes: ["combat-tags-dialog"], position: { width: 520 }, content,
    render: (event, dialog) => { const root = dialog.element; sync(root); root.querySelectorAll(".ct-pick input").forEach(i => i.addEventListener("change", () => sync(root))); },
    buttons: [
      { action: "save", label: loc("Save"), icon: "fa-solid fa-check", default: true, callback: (event, button) => [...button.form.querySelectorAll(".ct-pick input:checked")].map(i => i.name) },
      { action: "cancel", label: loc("Cancel"), icon: "fa-solid fa-xmark", callback: () => null }
    ],
    rejectClose: false
  });
}

/** Choose the tags a creature carries (the base actor, so every token of it has them). */
async function editActorTags(actor) {
  if (!actor || !game.user.isGM) return;
  const base = actor.isToken ? (game.actors.get(actor.id) ?? actor) : actor;
  const ids = await pickTags(loc("ActorTitle", { name: base.name }), actorTags(base), loc("ActorHint"));
  if (ids) await base.setFlag(MOD, "tags", ids);
}

/** Choose this combat's tags: anything the GM ticks or unticks against the creatures' own tags is kept on the combat. */
async function editCombatTags(combat) {
  if (!combat || !game.user.isGM) return;
  const gathered = gatheredTags(combat), current = combatTags(combat).map(t => t.id);
  const ids = await pickTags(loc("CombatTitle"), current, loc("CombatHint"));
  if (!ids) return;
  const chosen = new Set(ids);
  await combat.update({ [`flags.${MOD}`]: { added: ids.filter(id => !gathered.has(id)), removed: [...gathered].filter(id => !chosen.has(id)) } });
}

// ---------------------------------------------------------------- showing them

/** Show a combat's tags to the players: the banner (on every screen), the chat card, and the tracker. */
const revealing = new Set(); // (several creatures roll initiative at once: show the tags only once)
async function reveal(combat) {
  if (!game.user.isGM || !combat || isRevealed(combat) || revealing.has(combat.id)) return;
  const tags = combatTags(combat);
  if (!tags.length) return;
  revealing.add(combat.id);
  try { await combat.setFlag(MOD, "revealed", true); } finally { revealing.delete(combat.id); }
  if (game.settings.get(MOD, "chat")) {
    const body = grouped(tags).map(g => `<section style="--ct-group:${g.color}"><h4>${esc(g.name)}</h4><ul>${g.tags.map(t => `<li><i class="${esc(t.icon)}"></i> <b>${esc(t.name)}</b>: ${esc(t.text)}</li>`).join("")}</ul></section>`).join("");
    await ChatMessage.create({ speaker: { alias: loc("Speaker") }, content: `<div class="ct-chat"><h3><i class="fa-solid fa-tags"></i> ${esc(loc("ChatTitle"))}</h3>${body}</div>` });
  }
}

async function hide(combat) {
  if (game.user.isGM && combat) await combat.setFlag(MOD, "revealed", false);
}

/** The banner across the top of the screen. Click it, or wait, and it goes. */
function showBanner(combat) {
  if (!game.settings.get(MOD, "banner")) return;
  const tags = combatTags(combat);
  if (!tags.length) return;
  document.querySelector(".ct-banner")?.remove();
  const el = document.createElement("div");
  el.className = "ct-banner";
  el.innerHTML = `<header><i class="fa-solid fa-tags"></i> ${esc(loc("BannerTitle"))}</header>
    <div class="ct-banner-groups">${grouped(tags).map(g => `<section style="--ct-group:${g.color}"><h4>${esc(g.name)}</h4><ul>${g.tags.map(t => `<li><i class="${esc(t.icon)}"></i><div><b>${esc(t.name)}</b><span>${esc(t.text)}</span></div></li>`).join("")}</ul></section>`).join("")}</div>
    <footer>${esc(loc("BannerClose"))}</footer>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add("open"));
  const close = () => { el.classList.remove("open"); setTimeout(() => el.remove(), 400); };
  el.addEventListener("click", close);
  setTimeout(close, Math.max(4, Number(game.settings.get(MOD, "bannerSeconds")) || 15) * 1000);
}

/** One tag as a small chip, with its meaning (and any clash) on hover. */
function chip(t, tags, g) {
  const clashWith = t.excludes.filter(x => tags.some(o => o.id === x)).map(x => tags.find(o => o.id === x)?.name);
  const tip = `<b>${esc(t.name)}</b> <small>(${esc(groupName(t.group))})</small><br>${esc(t.text)}${clashWith.length ? `<br><em>${esc(loc("Clash", { tags: clashWith.join(", ") }))}</em>` : ""}`;
  return `<span class="ct-chip${clashWith.length ? " clash" : ""}" style="--ct-group:${g?.color ?? groupColor(t.group)}" data-id="${esc(t.id)}" data-tooltip-html="${esc(tip)}"><i class="${esc(t.icon)}"></i>${esc(t.name)}</span>`;
}

/** The tags as one row per group, each with its group's name. */
const groupRows = tags => grouped(tags).map(g => `<div class="ct-group-row" style="--ct-group:${g.color}"><span class="ct-group-name">${esc(g.name)}</span><span class="ct-group-chips">${g.tags.map(t => chip(t, tags, g)).join("")}</span></div>`).join("");

/** The row of tags under the combat tracker's header. The GM always sees it, with controls; the players once it is shown. */
function decorateTracker(app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return;
  root.querySelector(".ct-strip")?.remove();
  const combat = app.viewed ?? game.combat;
  if (!combat) return;
  const tags = combatTags(combat), shown = isRevealed(combat), gm = game.user.isGM;
  if (!gm && (!shown || !tags.length)) return;
  const strip = document.createElement("div");
  strip.className = `ct-strip${shown ? "" : " hidden-tags"}`;
  const chips = groupRows(tags);
  const controls = gm ? `<span class="ct-controls">
      <a data-ct="edit" data-tooltip="${esc(loc("EditCombat"))}"><i class="fa-solid fa-pen-to-square"></i></a>
      <a data-ct="${shown ? "hide" : "reveal"}" data-tooltip="${esc(loc(shown ? "HideTip" : "RevealTip"))}"><i class="fa-solid ${shown ? "fa-eye" : "fa-eye-slash"}"></i></a>
    </span>` : "";
  strip.innerHTML = `<div class="ct-strip-head"><i class="fa-solid fa-tags ct-lead"></i><span>${esc(loc("ChatTitle"))}</span>${controls}</div><div class="ct-chips">${chips || `<em class="ct-none">${esc(loc("None"))}</em>`}</div>`;
  strip.querySelector('[data-ct="edit"]')?.addEventListener("click", () => editCombatTags(combat));
  strip.querySelector('[data-ct="reveal"]')?.addEventListener("click", () => reveal(combat));
  strip.querySelector('[data-ct="hide"]')?.addEventListener("click", () => hide(combat));
  const header = root.querySelector(".combat-tracker-header") ?? root.querySelector("header");
  if (header) header.after(strip); else root.prepend(strip);
}

const rerenderTracker = () => { ui.combat?.render(); for (const app of foundry.applications.instances.values()) if (app instanceof foundry.applications.sidebar.tabs.CombatTracker && app !== ui.combat) app.render(); };

// ---------------------------------------------------------------- the tags on screen

/**
 * The tags always in view during a fight, so nobody has to open the combat tracker: under the Carousel Combat Tracker
 * when it is open, otherwise at the top of the screen. Each tag shows its icon and name, coloured by its group;
 * hovering one shows what it means. The players see the bar once the tags are shown; the GM sees it dimmed until then.
 */
let hudObserver = null;
/** Put the bar just under the lowest portrait of the docked Carousel. */
function placeHud() {
  const dock = document.querySelector("#combat-dock"), bar = dock?.querySelector(".ct-hud.floating");
  if (!bar) return;
  const top = dock.getBoundingClientRect().top;
  const bottom = Math.max(0, ...[...dock.querySelectorAll(".combatant-portrait")].map(p => p.getBoundingClientRect().bottom - top));
  bar.style.top = `${Math.round(bottom + 6)}px`;
}
const placeHudSoon = foundry.utils.debounce(placeHud, 60);
function refreshHud() {
  document.querySelectorAll(".ct-hud").forEach(e => e.remove());
  if (!game.settings.get(MOD, "hud")) return;
  const combat = game.combat;
  if (!combat) return;
  const tags = combatTags(combat), shown = isRevealed(combat), gm = game.user.isGM;
  if (!tags.length || (!gm && !shown)) return;
  const bar = document.createElement("div");
  bar.className = `ct-hud${shown ? "" : " hidden-tags"}`;
  bar.innerHTML = `${gm && !shown ? `<i class="fa-solid fa-eye-slash ct-hud-hidden" data-tooltip="${esc(loc("HudHidden"))}"></i>` : ""}${grouped(tags).map(g => `<span class="ct-hud-group" style="--ct-group:${g.color}" data-tooltip="${esc(g.name)}">${g.tags.map(t => chip(t, tags, g)).join("")}</span>`).join("")}`;
  const dock = document.querySelector("#combat-dock");
  if (dock) {
    bar.classList.add("on-dock");
    dock.append(bar);
    // docked at the top, the Carousel keeps room for its enlarged active portrait: sit just under the portraits
    // themselves, and follow them as they grow and shrink from turn to turn
    if (document.body.classList.contains("combat-dock-docked")) {
      bar.classList.add("floating");
      placeHud();
      hudObserver?.disconnect();
      const row = dock.querySelector("#combatants");
      if (row) {
        // the Carousel replaces its portraits when it redraws, and animates them: follow the row, not the portraits
        hudObserver = new MutationObserver(placeHudSoon);
        hudObserver.observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
        if (!dock.dataset.ctHud) { dock.dataset.ctHud = "1"; dock.addEventListener("transitionend", placeHudSoon); dock.addEventListener("animationend", placeHudSoon); }
      }
    }
  }
  else {
    const top = document.querySelector("#ui-top");
    if (!top) return;
    bar.classList.add("on-top");
    top.append(bar);
  }
}
const refreshHudSoon = foundry.utils.debounce(refreshHud, 100);

// ---------------------------------------------------------------- the tag editor (settings)

class TagEditor extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "combat-tags-editor", tag: "form", classes: ["combat-tags-editor"],
    window: { title: "COMBATTAGS.EditorTitle", icon: "fa-solid fa-tags", resizable: true },
    position: { width: 720, height: 640 },
    form: { handler: TagEditor.#save, closeOnSubmit: true },
    actions: { add: TagEditor.#add, remove: TagEditor.#remove, reset: TagEditor.#reset }
  };

  #tags = null;

  async _renderHTML() {
    this.#tags ??= allTags();
    const tags = this.#tags;
    const rows = tags.map((t, i) => `
      <fieldset class="ct-row" data-index="${i}">
        <div class="ct-row-head">
          <i class="${esc(t.icon)} ct-preview"></i>
          <input type="text" name="name-${i}" value="${esc(t.name)}" placeholder="${esc(loc("TagName"))}">
          <input type="text" name="icon-${i}" value="${esc(t.icon)}" placeholder="fa-solid fa-tag" data-tooltip="${esc(loc("IconTip"))}">
          <select name="group-${i}" data-tooltip="${esc(loc("GroupTip"))}">${GROUPS.map(g => `<option value="${g.id}" ${t.group === g.id ? "selected" : ""}>${esc(groupName(g.id))}</option>`).join("")}</select>
          <button type="button" data-action="remove" data-index="${i}" data-tooltip="${esc(loc("Delete"))}"><i class="fa-solid fa-trash"></i></button>
        </div>
        <textarea name="text-${i}" rows="2">${esc(t.text)}</textarea>
        <label class="ct-excl">${esc(loc("Excludes"))}
          <select name="excludes-${i}" multiple>${tags.map((o, j) => j === i ? "" : `<option value="${esc(o.id)}" ${t.excludes.includes(o.id) ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select>
        </label>
        <input type="hidden" name="id-${i}" value="${esc(t.id)}">
      </fieldset>`).join("");
    return `<div class="ct-editor-body"><p class="hint">${esc(loc("EditorHint"))}</p>${rows}</div>
      <footer class="form-footer">
        <button type="button" data-action="add"><i class="fa-solid fa-plus"></i> ${esc(loc("AddTag"))}</button>
        <button type="button" data-action="reset"><i class="fa-solid fa-rotate-left"></i> ${esc(loc("ResetTags"))}</button>
        <button type="submit"><i class="fa-solid fa-floppy-disk"></i> ${esc(loc("Save"))}</button>
      </footer>`;
  }

  _replaceHTML(result, content) {
    content.innerHTML = result;
    content.querySelectorAll('input[name^="icon-"]').forEach(inp => inp.addEventListener("input", () => { const p = inp.closest(".ct-row").querySelector(".ct-preview"); p.className = `${inp.value || "fa-solid fa-tag"} ct-preview`; }));
  }

  /** What the form holds now (so adding or removing a row keeps unsaved edits). */
  #read() {
    const form = this.element, fd = new foundry.applications.ux.FormDataExtended(form).object;
    return this.#tags.map((t, i) => ({
      id: fd[`id-${i}`] ?? t.id, name: String(fd[`name-${i}`] ?? t.name).trim() || t.name, icon: String(fd[`icon-${i}`] ?? t.icon).trim(),
      group: String(fd[`group-${i}`] ?? t.group ?? "other"), text: String(fd[`text-${i}`] ?? t.text), excludes: [...(form.querySelector(`select[name="excludes-${i}"]`)?.selectedOptions ?? [])].map(o => o.value)
    }));
  }

  static #add() { this.#tags = this.#read(); this.#tags.push({ id: foundry.utils.randomID(8), name: loc("NewTag"), icon: "fa-solid fa-tag", group: "other", text: "", excludes: [] }); this.render(); }
  static #remove(event, target) { const i = Number(target.dataset.index); this.#tags = this.#read(); const gone = this.#tags.splice(i, 1)[0]; for (const t of this.#tags) t.excludes = t.excludes.filter(x => x !== gone?.id); this.render(); }
  static async #reset() {
    const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: loc("ResetTags") }, content: `<p>${esc(loc("ResetConfirm"))}</p>` });
    if (ok) { this.#tags = defaultTags(); this.render(); }
  }
  static async #save() {
    const tags = this.#read();
    // exclusions only need naming on one side; keep them tidy on both
    const byId = new Map(tags.map(t => [t.id, t]));
    for (const t of tags) for (const x of t.excludes) { const o = byId.get(x); if (o && !o.excludes.includes(t.id)) o.excludes.push(t.id); }
    await game.settings.set(MOD, "tags", tags);
    rerenderTracker(); refreshHud();
  }
}

// ---------------------------------------------------------------- hooks

Hooks.once("init", () => {
  const reg = (key, data) => game.settings.register(MOD, key, { scope: "world", config: true, ...data });
  game.settings.register(MOD, "tags", { scope: "world", config: false, type: Object, default: defaultTags(), onChange: () => { rerenderTracker(); refreshHudSoon(); } });
  game.settings.registerMenu(MOD, "editor", { name: "COMBATTAGS.EditorName", label: "COMBATTAGS.EditorLabel", hint: "COMBATTAGS.EditorMenuHint", icon: "fa-solid fa-tags", type: TagEditor, restricted: true });
  reg("revealOn", { name: "COMBATTAGS.RevealOnName", hint: "COMBATTAGS.RevealOnHint", type: String, default: "initiative",
    choices: { initiative: "COMBATTAGS.RevealInitiative", start: "COMBATTAGS.RevealStart", manual: "COMBATTAGS.RevealManual" } });
  reg("banner", { name: "COMBATTAGS.BannerName", hint: "COMBATTAGS.BannerHint", type: Boolean, default: true });
  reg("bannerSeconds", { name: "COMBATTAGS.BannerSecondsName", hint: "COMBATTAGS.BannerSecondsHint", type: Number, default: 15, range: { min: 4, max: 60, step: 1 } });
  reg("chat", { name: "COMBATTAGS.ChatName", hint: "COMBATTAGS.ChatHint", type: Boolean, default: true });
  reg("hud", { name: "COMBATTAGS.HudName", hint: "COMBATTAGS.HudHint", type: Boolean, default: true, onChange: () => refreshHud() });
  reg("flux", { name: "COMBATTAGS.FluxName", hint: "COMBATTAGS.FluxHint", type: Boolean, default: true });
});

Hooks.once("ready", () => {
  game.modules.get(MOD).api = { allTags, actorTags, combatTags, editActorTags, editCombatTags, reveal, hide, DEFAULT_TAGS, DND5E_WORDING, defaultTags };
});

Hooks.on("renderCombatTracker", decorateTracker);
// the bar on screen: whenever the Carousel draws itself, the active combat changes, or the scene changes
Hooks.on("renderCombatDock", refreshHudSoon);
Hooks.on("closeCombatDock", refreshHudSoon);
Hooks.on("canvasReady", refreshHudSoon);
Hooks.on("createCombat", refreshHudSoon);
Hooks.on("deleteCombat", refreshHudSoon);
Hooks.once("ready", refreshHudSoon);

// initiative rolled (the first time anyone in the combat has one)
Hooks.on("updateCombatant", (combatant, changes) => {
  if (!game.user.isGM || game.users.activeGM !== game.user) return;
  if (!("initiative" in changes) || changes.initiative === null) return;
  if (game.settings.get(MOD, "revealOn") !== "initiative") return;
  reveal(combatant.parent);
});

Hooks.on("updateCombat", async (combat, changes, options) => {
  const flags = changes.flags?.[MOD];
  if (flags || "active" in changes || "scene" in changes) refreshHudSoon();
  else if ("turn" in changes || "round" in changes) setTimeout(placeHud, 450); // (after the Carousel's own animation)
  if (flags) {
    rerenderTracker();
    if (flags.revealed === true) showBanner(combat);
  }
  if (!game.user.isGM || game.users.activeGM !== game.user) return;
  // the combat starts
  if (changes.round === 1 && (combat.previous?.round ?? 0) === 0 && game.settings.get(MOD, "revealOn") !== "manual") reveal(combat);
  // a new round: Initiative Flux rerolls everyone
  if ("round" in changes && options?.direction === 1 && changes.round > 1 && game.settings.get(MOD, "flux") && combatTags(combat).some(t => t.id === "flux")) {
    const ids = combat.combatants.map(c => c.id);
    await combat.resetAll({ updateTurn: false });
    await combat.rollInitiative(ids, { updateTurn: false, messageOptions: { flavor: loc("FluxFlavor") } });
    await combat.update({ turn: 0 });
    ChatMessage.create({ speaker: { alias: loc("Speaker") }, content: `<p><i class="fa-solid fa-shuffle"></i> ${esc(loc("FluxChat", { round: changes.round }))}</p>` });
  }
});

// a creature's tags changed, or creatures came or went: the tracker shows the new set
Hooks.on("updateActor", (actor, changes) => { if (changes.flags?.[MOD]) { rerenderTracker(); refreshHudSoon(); } });
Hooks.on("createCombatant", () => { rerenderTracker(); refreshHudSoon(); });
Hooks.on("deleteCombatant", () => { rerenderTracker(); refreshHudSoon(); });

// choosing a creature's tags: the actor directory's menu, and a button on the sheet
Hooks.on("getActorContextOptions", (app, options) => {
  options.push({
    label: "COMBATTAGS.ActorMenu", icon: "fa-solid fa-tags", visible: () => game.user.isGM,
    onClick: (event, li) => editActorTags(game.actors.get(li.closest("[data-entry-id]")?.dataset.entryId))
  });
});
Hooks.on("getHeaderControlsApplicationV2", (app, controls) => {
  if (!game.user.isGM || !(app.document instanceof Actor)) return;
  controls.push({ icon: "fa-solid fa-tags", label: "COMBATTAGS.ActorMenu", action: "combatTags", onClick: () => editActorTags(app.document) });
});
Hooks.on("getActorSheetHeaderButtons", (app, buttons) => { // (sheets still on the older kind of window)
  if (!game.user.isGM || !(app.document instanceof Actor)) return;
  buttons.unshift({ label: loc("ActorButton"), class: "combat-tags", icon: "fa-solid fa-tags", onclick: () => editActorTags(app.document) });
});
