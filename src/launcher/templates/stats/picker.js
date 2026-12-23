// Who the pages compare: whole servers and single people, picked in the bar
// above every page and saved in the browser.

const picker = document.getElementById("picker");

// {guilds, people}: the servers picked whole, and people from others. Servers
// by ID, not by member, so whoever joins one later is included.
let pick = null;

// ---------- Servers and people ----------

function primaryServer() { return people.servers.find((s) => s.id === people.primary); }
function serverById(id) { return people.servers.find((s) => s.id === id); }
function othersIn(server) { return server.members.filter((id) => !isMe(id)); }
// The viewer and everyone in `servers`, as a set.
function everyoneIn(servers) { return new Set([people.me, ...servers.flatMap((s) => s.members)]); }
function hasAll(set, ids) { return ids.every((id) => set.has(id)); }

// The viewer and everyone the pick stands for.
function pickedPeople() {
  const guilds = people.servers.filter((s) => pick.guilds.includes(s.id));
  return new Set([...everyoneIn(guilds), ...pick.people]);
}
// The server picked with nobody else, if the pick is one.
function pickedServer() {
  const picked = pickedPeople();
  return people.servers.find((s) => {
    const others = othersIn(s);
    return others.length === picked.size - 1 && hasAll(picked, others);
  });
}
function pickName() {
  const server = pickedServer(), size = pickedPeople().size;
  if (server) return serverName(server);
  if (size === 1) return "Just you";
  return size === everyoneIn(people.servers).size ? "All your servers" : count(size) + " people";
}
// Whether to mark a player as from the primary server: only beside people
// from elsewhere.
function isMarked(id) {
  const primary = primaryServer();
  if (!primary || isMe(id) || !primary.members.includes(id)) return false;
  const listed = [...pickedPeople(), ...(reply && reply.player ? [reply.player] : [])];
  return listed.some((other) => !primary.members.includes(other));
}

// ---------- The pick ----------

function pickParams() {
  return { guilds: pick.guilds.join(","), people: [people.me, ...pick.people].join(",") };
}

// What was saved, less what the viewer no longer shares; the primary server
// if nothing was.
function savedPick() {
  const saved = page.recallJson("stats_pick");
  if (!saved || !Array.isArray(saved.guilds) || !Array.isArray(saved.people)) {
    const home = primaryServer() || people.servers[0];
    return { guilds: home ? [home.id] : [], people: [] };
  }
  const known = everyoneIn(people.servers);
  return {
    guilds: saved.guilds.filter(serverById),
    people: saved.people.filter((id) => !isMe(id) && known.has(id)),
  };
}

// Picks the people in `picked`. Of the servers with IDs in `whole`, those all
// of whose members are in it are picked as servers.
function setPick(picked, whole) {
  const servers = people.servers.filter((s) => whole.includes(s.id) && hasAll(picked, othersIn(s)));
  const covered = everyoneIn(servers);
  pick = {
    guilds: servers.map((s) => s.id),
    people: [...picked].filter((id) => !covered.has(id)),
  };
  page.rememberJson("stats_pick", pick);
  showPick();
  load();
}
function pickOnly(servers) { setPick(everyoneIn(servers), servers.map((s) => s.id)); }

function toggleServer(server, on) {
  const picked = pickedPeople();
  othersIn(server).forEach((id) => { if (on) picked.add(id); else picked.delete(id); });
  setPick(picked, on ? [...pick.guilds, server.id] : pick.guilds.filter((id) => id !== server.id));
}
function togglePerson(id, on) {
  const picked = pickedPeople();
  if (on) picked.add(id); else picked.delete(id);
  // Ticking the last of a server picks the server.
  const theirs = on ? people.servers.filter((s) => s.members.includes(id)) : [];
  setPick(picked, [...pick.guilds, ...theirs.map((s) => s.id)]);
}

// ---------- The menu ----------

function serverSection(server, i) {
  const name = serverName(server), open = i === 0;
  return html`<section data-server="${server.id}">
    <div class="picker-server">
      <label class="check-row"><input type="checkbox" data-whole><b>${name}</b>
        ${server === primaryServer() && html`<span class="pill primary">Primary</span>`}</label>
      <button type="button" data-only aria-label="Only ${name}">Only</button>
      <button type="button" class="picker-fold" aria-expanded="${open}"
        aria-label="People in ${name}"><small></small> <i>▾</i></button>
    </div>
    <div class="picker-people" ${!open && html`hidden`}>
      ${othersIn(server).sort(byName).map((id) => html`<label class="check-row"><input
        type="checkbox" data-person="${id}"><span>${nameOf(id)}</span></label>`)}
    </div>
  </section>`;
}

function setUpPicker() {
  pick = savedPick();
  picker.hidden = !people.servers.length;
  picker.innerHTML = html`<button type="button" class="control picker-open"
      aria-expanded="false" aria-controls="picker-menu"><span></span> <small>▾</small></button>
    <div id="picker-menu" class="picker-menu" hidden>
      <div class="picker-top">
        <input class="control" type="search" placeholder="Find someone" aria-label="Find someone">
        <button type="button" data-everyone>Everyone</button>
      </div>
      <div class="picker-list">${people.servers.map(serverSection)}</div>
      <p class="note">You're always included.</p>
    </div>`;
  showPick();
}

function showPick() {
  const picked = pickedPeople();
  picker.querySelector(".picker-open span").textContent = pickName();
  picker.querySelectorAll("[data-person]").forEach((box) => {
    box.checked = picked.has(box.dataset.person);
  });
  picker.querySelectorAll("[data-server]").forEach((section) => {
    const server = serverById(section.dataset.server), others = othersIn(server);
    const n = others.filter((id) => picked.has(id)).length;
    const box = section.querySelector("[data-whole]");
    box.checked = others.length ? n === others.length : pick.guilds.includes(server.id);
    box.indeterminate = n > 0 && n < others.length;
    section.querySelector(".picker-fold small").textContent = n + "/" + others.length;
  });
}

function isExpanded(button) { return button.getAttribute("aria-expanded") === "true"; }
function openPicker(open) {
  picker.querySelector(".picker-menu").hidden = !open;
  picker.querySelector(".picker-open").setAttribute("aria-expanded", open);
}
function openServer(section, open) {
  section.querySelector(".picker-people").hidden = !open;
}

// Shows only people whose name has `text` in it, in every server.
function findPeople(text) {
  picker.querySelectorAll("[data-server]").forEach((section) => {
    const rows = [...section.querySelectorAll(".picker-people .check-row")];
    rows.forEach((row) => { row.hidden = !row.textContent.toLowerCase().includes(text); });
    section.hidden = text && rows.every((row) => row.hidden);
    openServer(section, text || isExpanded(section.querySelector(".picker-fold")));
  });
}

picker.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  const section = button.closest("[data-server]");
  if (button.matches(".picker-open")) openPicker(!isExpanded(button));
  else if (button.matches("[data-everyone]")) pickOnly(people.servers);
  else if (button.matches("[data-only]")) pickOnly([serverById(section.dataset.server)]);
  else {
    const open = !isExpanded(button);
    button.setAttribute("aria-expanded", open);
    openServer(section, open);
  }
});
picker.addEventListener("change", (e) => {
  const { checked, dataset } = e.target;
  if (dataset.person) togglePerson(dataset.person, checked);
  else if ("whole" in dataset) {
    toggleServer(serverById(e.target.closest("[data-server]").dataset.server), checked);
  }
});
picker.addEventListener("input", (e) => {
  if (e.target.type === "search") findPeople(e.target.value.trim().toLowerCase());
});
document.addEventListener("pointerdown", (e) => {
  if (people && !picker.contains(e.target)) openPicker(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !people || picker.querySelector(".picker-menu").hidden) return;
  openPicker(false);
  picker.querySelector(".picker-open").focus();
});
