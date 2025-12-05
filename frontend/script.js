/* ============================
   script.js — core app + simulated BloodBot (hidden until user clicks "Chat with BloodBot")
   ============================ */

/* helpers */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

/* ---------- session & UI ---------- */
let loggedInUser = JSON.parse(localStorage.getItem('loggedInUser') || 'null');

function refreshUserState() {
    loggedInUser = JSON.parse(localStorage.getItem('loggedInUser') || 'null');
    const ui = $('#userInfo');
    const loginLink = $('#loginLink');
    const logoutLink = $('#logoutLink');
    const donateLink = $('#donateLink');
    const requestLink = $('#requestLink');
    if (ui) ui.textContent = loggedInUser ? `Logged in as: ${loggedInUser.email} (${loggedInUser.role})` : 'Not logged in';
    if (loginLink && logoutLink) {
        if (loggedInUser) { loginLink.style.display = 'none'; logoutLink.style.display = 'block'; }
        else { loginLink.style.display = 'block'; logoutLink.style.display = 'none'; }
    }
    if (!loggedInUser) {
        if (donateLink) donateLink.style.display = 'none';
        if (requestLink) requestLink.style.display = 'none';
    }
}
refreshUserState();

function logout() {
    localStorage.removeItem('loggedInUser');
    refreshUserState();
    alert('Logged out');
    location.href = 'index.html';
}

/* ---------- hero greeting (index) ---------- */
(function initHero() {
    const hero = $('#heroSection');
    if (!hero) return;
    const title = $('#heroTitle');
    const images = ['img.jpg', 'img1.jpg', 'img2.jpg', 'img3.jpg'];
    let idx = 0;
    function setBg() { hero.style.backgroundImage = `url('${images[idx]}')`; }
    function next() { idx = (idx + 1) % images.length; setBg(); }
    setBg(); setInterval(next, 4000);
    if (title && loggedInUser) {
        const short = loggedInUser.email.split('@')[0];
        title.textContent = `Welcome ${short} — Donate Blood. Save Lives.`;
    }
})();

/* ---------- AUTH (login.html) ---------- */
(function authModule() {
    const form = $('#authForm');
    if (!form) return;
    const toggle = $('#toggleBtn'), title = $('#formTitle'), submitBtn = $('#submitBtn');
    let isLogin = true;
    toggle.addEventListener('click', () => {
        isLogin = !isLogin;
        title.textContent = isLogin ? 'Login' : 'Register';
        submitBtn.textContent = isLogin ? 'Login' : 'Register';
        toggle.textContent = isLogin ? 'Switch to Register' : 'Switch to Login';
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = $('#email').value.trim().toLowerCase();
        const pwd = $('#password').value.trim();
        const role = $('#role').value;
        if (!email || !pwd) return alert('Enter email and password');
        const key = role === 'donor' ? 'donorUsers' : 'requesterUsers';
        const users = JSON.parse(localStorage.getItem(key) || '[]');
        if (isLogin) {
            const u = users.find(x => x.email === email && x.password === pwd);
            if (!u) return alert('Invalid credentials for this role');
            localStorage.setItem('loggedInUser', JSON.stringify({ email, role }));
            refreshUserState();
            alert('Logged in');
            location.href = 'index.html';
        } else {
            if (users.some(x => x.email === email)) return alert('Email already registered for this role');
            users.push({ email, password: pwd });
            localStorage.setItem(key, JSON.stringify(users));
            alert('Registered. Now login.');
            isLogin = true; title.textContent = 'Login'; submitBtn.textContent = 'Login'; toggle.textContent = 'Switch to Register';
            form.reset();
        }
    });
})();

/* ---------- DONOR (donate.html) ---------- */
(function donorModule() {
    const form = document.querySelector('.donor-form');
    if (!form) return;
    if (!loggedInUser) { alert('Please login first'); location.href = 'login.html'; return; }
    const emailInput = form.querySelector("input[type='email']");
    if (emailInput) { emailInput.value = loggedInUser.email; emailInput.disabled = true; }
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = form.querySelector("input[type='text']").value.trim();
        const phone = form.querySelector("input[type='tel']").value.trim();
        const bloodGroup = form.querySelector("select").value;
        if (!name || !phone || !bloodGroup) return alert('Fill all fields');
        const donors = JSON.parse(localStorage.getItem('donors') || '[]');
        donors.push({ email: loggedInUser.email, name, phone, bloodGroup });
        localStorage.setItem('donors', JSON.stringify(donors));
        alert('Donor registered');
        form.reset();
        if (emailInput) { emailInput.value = loggedInUser.email; emailInput.disabled = true; }
    });
})();

/* ---------- REQUEST + MATCH (request.html) ---------- */
(function requestModule() {
    const form = document.querySelector('.request-form');
    if (!form) return;
    if (!loggedInUser) { alert('Please login first'); location.href = 'login.html'; return; }
    const emailInput = form.querySelector("input[type='email']");
    if (emailInput) { emailInput.value = loggedInUser.email; emailInput.disabled = true; }
    const matchContainer = $('#matchContainer');

    const compatibleDonorGroups = {
        'A+': ['A+', 'A-', 'O+', 'O-'],
        'A-': ['A-', 'O-'],
        'B+': ['B+', 'B-', 'O+', 'O-'],
        'B-': ['B-', 'O-'],
        'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
        'AB-': ['A-', 'B-', 'AB-', 'O-'],
        'O+': ['O+', 'O-'],
        'O-': ['O-']
    };

    function findMatches(bg) {
        const donors = JSON.parse(localStorage.getItem('donors') || '[]');
        const groups = compatibleDonorGroups[bg] || [];
        return donors.filter(d => groups.includes(d.bloodGroup));
    }

    function renderMatches(matches, name, bg) {
        if (!matchContainer) return;
        matchContainer.innerHTML = `<h4 style="color:crimson;margin:6px 0">Matches for ${name} (${bg})</h4>`;
        if (matches.length === 0) {
            matchContainer.innerHTML += `<div style="color:#ddd">No matches found.</div>`;
        } else {
            matches.forEach(m => {
                const div = document.createElement('div');
                div.className = 'match-item';
                div.style.padding = '8px';
                div.style.marginBottom = '8px';
                div.style.borderRadius = '6px';
                div.style.background = '#0c0c0c';
                div.innerHTML = `<strong>${m.name}</strong> — ${m.bloodGroup} — ${m.phone} — ${m.email}`;
                matchContainer.appendChild(div);
            });
        }
        matchContainer.style.display = 'block';
        matchContainer.scrollIntoView({ behavior: 'smooth' });
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fields = form.querySelectorAll('input,select,textarea');
        const req = {
            email: loggedInUser.email,
            name: fields[0].value.trim(),
            phone: fields[1].value.trim(),
            bloodGroup: fields[3].value,
            age: fields[4].value,
            hospital: fields[5].value.trim(),
            date: fields[6].value,
            message: fields[7].value.trim()
        };
        if (!req.name || !req.phone || !req.bloodGroup || !req.hospital) return alert('Fill required fields');
        const requests = JSON.parse(localStorage.getItem('requests') || '[]');
        requests.push(req);
        localStorage.setItem('requests', JSON.stringify(requests));
        alert('Request submitted');
        const matches = findMatches(req.bloodGroup);
        renderMatches(matches, req.name, req.bloodGroup);
        form.reset();
        if (emailInput) { emailInput.value = loggedInUser.email; emailInput.disabled = true; }
    });
})();

/* ---------- VIEW rendering & delete ---------- */
(function viewModule() {
    const donorTbody = document.querySelector('#donorTable tbody');
    const requestTbody = document.querySelector('#requestTable tbody');
    if (!donorTbody && !requestTbody) return;

    function renderDonors(filter = '') {
        const donors = JSON.parse(localStorage.getItem('donors') || '[]');
        donorTbody.innerHTML = '';
        donors.forEach((d, i) => {
            if (d.name.toLowerCase().includes(filter) || d.bloodGroup.toLowerCase().includes(filter)) {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${d.name}</td><td>${d.email}</td><td>${d.phone}</td><td>${d.bloodGroup}</td>
          <td>${loggedInUser && loggedInUser.email === d.email ? `<button class="delete-btn" data-i="${i}">Delete</button>` : ''}</td>`;
                donorTbody.appendChild(tr);
            }
        });
        $$('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = +btn.dataset.i;
                const donors = JSON.parse(localStorage.getItem('donors') || '[]');
                if (!confirm('Delete donor?')) return;
                donors.splice(idx, 1);
                localStorage.setItem('donors', JSON.stringify(donors));
                renderDonors($('#donorSearch')?.value.toLowerCase() || '');
            });
        });
    }

    function renderRequests(filter = '') {
        const requests = JSON.parse(localStorage.getItem('requests') || '[]');
        requestTbody.innerHTML = '';
        requests.forEach((r, i) => {
            if (r.name.toLowerCase().includes(filter) || r.bloodGroup.toLowerCase().includes(filter)) {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${r.name}</td><td>${r.phone}</td><td>${r.email}</td><td>${r.bloodGroup}</td>
          <td>${r.hospital}</td><td>${r.date}</td><td>${r.message}</td>
          <td>${loggedInUser && loggedInUser.email === r.email ? `<button class="delete-btn" data-i="${i}">Delete</button>` : ''}</td>`;
                requestTbody.appendChild(tr);
            }
        });
        requestTbody.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = +btn.dataset.i;
                const requests = JSON.parse(localStorage.getItem('requests') || '[]');
                if (!confirm('Delete request?')) return;
                requests.splice(idx, 1);
                localStorage.setItem('requests', JSON.stringify(requests));
                renderRequests($('#requestSearch')?.value.toLowerCase() || '');
            });
        });
    }

    renderDonors();
    renderRequests();
    $('#donorSearch')?.addEventListener('input', e => renderDonors(e.target.value.toLowerCase()));
    $('#requestSearch')?.addEventListener('input', e => renderRequests(e.target.value.toLowerCase()));
})();

/* ---------- Simulated BloodBot (hidden until click) ---------- */
(function bloodBotSim() {
    if ($('#bloodbot-toggle')) return; // already created

    const root = document.createElement('div');
    root.id = 'bloodbot-root';
    root.innerHTML = `
    <style>
      #bloodbot-toggle {
        position: fixed; right:18px; bottom:18px; z-index:9999;
        padding:10px 14px; border-radius:28px; background:crimson; border:none; color:#fff;
        font-size:15px; cursor:pointer; box-shadow: 0 8px 26px rgba(0,0,0,.45);
        display:flex;align-items:center;gap:8px;
      }
      #bloodbot-window {
        position: fixed; right: 18px; bottom: 78px; z-index:9999;
        width:380px; max-width:92vw; height:480px; background:#0b0b0c; border-radius:12px;
        box-shadow: 0 20px 50px rgba(0,0,0,.6); overflow:hidden; display:flex; flex-direction:column;
        transform: translateY(14px) scale(.98); opacity:0; pointer-events:none;
        transition: transform .22s ease, opacity .22s ease;
      }
      #bloodbot-window.open { transform: translateY(0) scale(1); opacity:1; pointer-events:auto; }
      #bloodbot-header { background:#111; padding:10px 12px; display:flex; align-items:center; justify-content:space-between; color:#fff; }
      #bloodbot-body { flex:1; padding:12px; overflow:auto; background: linear-gradient(180deg,#070707,#0a0a0a); }
      .b-msg{ background:#141414; color:#fff; padding:8px 10px; border-radius:10px; margin-bottom:8px; max-width:86%;}
      .u-msg{ background:#2a2a2a; color:#fff; padding:8px 10px; border-radius:10px; margin-bottom:8px; margin-left:auto; max-width:86%;}
      #bloodbot-controls { display:flex; gap:8px; padding:10px; background:#060606; align-items:center; }
      #bloodbot-controls input { flex:1; padding:8px; border-radius:8px; border:none; background:#111; color:#fff }
      #bloodbot-controls button { padding:8px 10px; border-radius:8px; border:none; background:crimson; color:#fff; cursor:pointer }
      #bloodbot-close { background:transparent;border:none;color:#bbb;font-size:18px;cursor:pointer }
      @media(max-width:420px){ #bloodbot-window{ right:8px; left:8px; width:auto; bottom:72px } }
    </style>

    <div id="bloodbot-window" role="dialog" aria-label="BloodBot chat">
      <div id="bloodbot-header">
        <div style="display:flex;align-items:center;gap:10px"><strong>BloodBot</strong><small style="color:#bbb">Simulated AI</small></div>
        <div>
          <button id="bloodbot-close" title="Close">✕</button>
        </div>
      </div>
      <div id="bloodbot-body" aria-live="polite"></div>
      <div id="bloodbot-controls">
        <input id="bloodbot-input" placeholder="Ask BloodBot (e.g. 'How to donate?')" aria-label="Ask BloodBot" />
        <button id="bloodbot-send">Send</button>
      </div>
    </div>
    <button id="bloodbot-toggle" aria-label="Open Chat with BloodBot">💬 Chat with BloodBot</button>
  `;
    document.body.appendChild(root);

    const toggle = $('#bloodbot-toggle');
    const win = $('#bloodbot-window');
    const closeBtn = $('#bloodbot-close');
    const messages = $('#bloodbot-body');
    const input = $('#bloodbot-input');
    const sendBtn = $('#bloodbot-send');

    const canned = {
        greetings: [
            "Hi — I'm BloodBot. Ask me about donating, requesting, or matching donors.",
            "Hello! I can help with donation FAQs and suggest compatible donors."
        ],
        donate: [
            "To donate: be 18–65 years old, weigh at least 45 kg, and be in good health. Use the Donate page to register.",
            "Donating is safe. Have a light meal, stay hydrated, and avoid alcohol 24 hours before donation."
        ],
        match: [
            "When you submit a request on the Request page I'll suggest compatible donors from our list.",
            "I can find donors with matching or compatible blood groups — try submitting a request."
        ],
        contact: [
            "You can find donor contact details on the View Data page once donors are registered.",
            "Donor contact info is available on the 'View Data' page if you're logged in."
        ],
        thanks: [
            "You're welcome — happy to help!",
            "Anytime! Wishing you health and safety."
        ],
        fallback: [
            "I can help with donation FAQs, matching donors (on Request page), or navigation. Try 'How to donate?'",
            "Sorry, I didn't catch that. Try asking: 'Who can donate?' or 'Can O- donate to AB+?'"
        ],
        compatYes: ["Yes — that is compatible.", "Yes, that match is possible."],
        compatNo: ["No — those groups are not compatible.", "Not compatible, please check the compatibility table."]
    };

    function random(a) { return a[Math.floor(Math.random() * a.length)]; }

    function getSimReply(text) {
        const t = text.toLowerCase();
        if (/how to donate|donate blood|become a donor/.test(t)) return random(canned.donate);
        if (/match|find donors|compatible donors/.test(t)) return random(canned.match);
        if (/contact|phone|email|where to contact/.test(t)) return random(canned.contact);
        if (/thank|thanks|thx/.test(t)) return random(canned.thanks);
        const m = t.match(/can\s+([abo0-9\+\-]{1,3})\s+donate\s+to\s+([abo0-9\+\-]{1,3})/i);
        if (m) {
            const g1 = m[1].toUpperCase(), g2 = m[2].toUpperCase();
            const compat = {
                'A+': ['A+', 'AB+'], 'A-': ['A+', 'A-', 'AB+', 'AB-'],
                'B+': ['B+', 'AB+'], 'B-': ['B+', 'B-', 'AB+', 'AB-'],
                'AB+': ['AB+'], 'AB-': ['AB+', 'AB-'],
                'O+': ['O+', 'A+', 'B+', 'AB+'], 'O-': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
            };
            const ok = compat[g1] && compat[g1].includes(g2);
            return ok ? random(canned.compatYes) : random(canned.compatNo);
        }
        if (/go to donate|open donate|donate page/.test(t)) return "Opening Donate page..." + (setTimeout(() => location.href = 'donate.html', 700), "");
        if (/go to request|open request|request page/.test(t)) return "Opening Request page..." + (setTimeout(() => location.href = 'request.html', 700), "");
        if (/go to view|open view|view page/.test(t)) return "Opening View Data page..." + (setTimeout(() => location.href = 'view.html', 700), "");
        return random(canned.fallback);
    }

    function appendUser(text) { const d = document.createElement('div'); d.className = 'u-msg'; d.textContent = text; messages.appendChild(d); messages.scrollTop = messages.scrollHeight; }
    function appendBot(text) { const d = document.createElement('div'); d.className = 'b-msg'; d.textContent = text; messages.appendChild(d); messages.scrollTop = messages.scrollHeight; }

    toggle.addEventListener('click', () => {
        win.classList.toggle('open');
        if (win.classList.contains('open')) {
            if (messages.children.length === 0) appendBot(random(canned.greetings));
            input.focus();
        }
    });
    closeBtn.addEventListener('click', () => win.classList.remove('open'));

    function sendText() {
        const v = input.value.trim();
        if (!v) return;
        appendUser(v);
        input.value = '';
        appendBot('...');
        setTimeout(() => {
            const last = messages.querySelectorAll('.b-msg');
            if (last && last.length) last[last.length - 1].remove();
            appendBot(getSimReply(v));
        }, 450 + Math.random() * 700);
    }

    sendBtn.addEventListener('click', sendText);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') sendText(); });
})();
