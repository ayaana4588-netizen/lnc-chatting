const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, { cors: { origin: "*" } });

let users = {};
let messagesLog = []; 

app.get('/', (req, res) => {
    res.send(`<!DOCTYPE html><html><head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LNC Pro Platform</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
        :root { --bg: #f0f2f5; --panel: #ffffff; --text: #1a1d2e; --border: #e0e0e0; --accent: #5865f2; --msg-bg: #f1f2f6; }
        .dark-theme { --bg: #0f111a; --panel: #16192b; --text: #f4f5f6; --border: #22253d; --accent: #5865f2; --msg-bg: #1a1d2e; }
        body { background: var(--bg); color: var(--text); display: flex; flex-direction: column; height: 100vh; width: 100vw; overflow: hidden; transition: background 0.3s, color 0.3s; }
        
        #announcement-banner { display: none; width: 100%; background: #ff4757; color: white; padding: 12px; text-align: center; font-weight: bold; font-size: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.2); position: relative; z-index: 5; }
        #announcement-banner button { background: rgba(0,0,0,0.2); border: none; color: white; padding: 3px 8px; border-radius: 4px; font-size: 11px; cursor: pointer; position: absolute; right: 15px; top: 10px; }
        
        #main-container { display: flex; flex-grow: 1; height: 100%; width: 100vw; overflow: hidden; }
        #login-wrap { display: flex; flex-direction: column; justify-content: center; align-items: center; width: 100vw; height: 100vh; position: absolute; z-index: 10; background: var(--bg); }
        .login-box { background: var(--panel); padding: 40px; border-radius: 12px; width: 90%; max-width: 400px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); border: 1px solid var(--border); text-align: center; }
        .login-box h2 { margin-bottom: 20px; color: var(--accent); }
        input, select { width: 100%; padding: 12px; background: var(--bg); border: 1px solid var(--border); border-radius: 6px; color: var(--text); font-size: 16px; margin-bottom: 20px; outline: none; }
        button { padding: 12px 24px; background: var(--accent); color: #fff; border: none; border-radius: 6px; font-size: 16px; font-weight: bold; cursor: pointer; }

        #app-wrap { display: none; width: 100vw; height: 100%; grid-template-columns: 240px 1fr 240px; }
        .sidebar { background: var(--panel); border-right: 1px solid var(--border); display: flex; flex-direction: column; padding: 20px; gap: 15px; }
        .sidebar h3 { font-size: 14px; text-transform: uppercase; color: var(--accent); letter-spacing: 1px; margin-bottom: 10px; }
        .user-list { list-style: none; display: flex; flex-direction: column; gap: 8px; overflow-y: auto; flex-grow: 1; }
        .user-item { padding: 8px; background: var(--bg); border-radius: 6px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-size: 14px; border: 1px solid var(--border); }
        .user-item:hover { border-color: var(--accent); }

      .main-chat { display: flex; flex-direction: column; height: 100%; max-height: 100%; min-height: 0; background: var(--bg); border-right: 1px solid var(--border); overflow: hidden; }
        .chat-header { padding: 15px 20px; background: var(--panel); border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
        #messages { flex-grow: 1; overflow-y: auto; max-height: calc(100vh - 130px); padding: 20px; list-style: none; display: flex; flex-direction: column; gap: 14px; }
        
        .msg-box-item { display: flex; flex-direction: column; }
        .msg-node { background: var(--msg-bg); padding: 12px; border-radius: 8px; border: 1px solid var(--border); width: fit-content; max-width: 80%; position: relative; }
        .msg-node strong { color: var(--accent); display: block; font-size: 13px; margin-bottom: 4px; }
        .del-btn { display: none; position: absolute; right: 10px; top: 5px; color: #ff4757; background: none; border: none; cursor: pointer; font-size: 14px; font-weight: bold; }
        .is-admin .msg-node:hover .del-btn { display: inline; }
        .pm-badge { background: #ff9f43; color: white; font-size: 10px; padding: 2px 5px; border-radius: 4px; margin-left: 5px; font-weight: bold; display: inline-block; }

        .input-bar { padding: 20px; background: var(--panel); display: flex; gap: 10px; }
        #msg-input { flex-grow: 1; margin-bottom: 0; }
        .controls-panel { background: var(--panel); padding: 20px; display: flex; flex-direction: column; gap: 20px; }
        .theme-toggle { width: 100%; }
        
        #admin-modal { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.75); z-index: 100; justify-content: center; align-items: center; }
        .admin-tag { background: #ff4757; color: white; font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: bold; }
        .active-pm-target { color: #ff9f43; font-weight: bold; }
        @media(max-width: 768px) { #app-wrap { grid-template-columns: 1fr; } .sidebar, .controls-panel { display: none; } }
    </style>
</head>
<body class="dark-theme">

    <div id="announcement-banner">
        📢 <span id="banner-text">Announcement</span>
        <button onclick="closeBanner()">Dismiss</button>
    </div>

    <div id="main-container">
        <div id="login-wrap">
            <div class="login-box">
                <h2>Sign Into LNC</h2>
                <input id="nick-input" placeholder="Choose a username..." maxlength="15"/>
                <button onclick="connectMe()">Enter Room</button>
            </div>
        </div>

        <div id="admin-modal">
            <div class="login-box" id="admin-auth-fields">
                <h2>Moderator Verification</h2>
                <input id="admin-user" placeholder="Admin Username"/>
                <input id="admin-pass" type="password" placeholder="Admin Password"/>
                <button onclick="verifyAdmin()">Login As Admin</button>
                <button onclick="closeAdminModal()" style="background:#ff4757; margin-top:10px;">Cancel</button>
            </div>
            
            <div class="login-box" id="admin-dashboard-fields" style="display:none; max-width: 450px;">
                <h2 style="color:#ff4757; margin-bottom:15px;">🛡️ Admin Control Panel</h2>
                <div style="text-align: left; margin-bottom: 15px;">
                    <label style="font-size: 13px; font-weight: bold; margin-bottom: 5px; display: block;">Select Target User:</label>
                    <select id="admin-target-dropdown">
                        <option value="">-- Choose an active user --</option>
                    </select>
                </div>
                <input id="rename-input" placeholder="Enter new user handle..." style="padding:10px; font-size:14px; margin-bottom:10px;"/>
                <button onclick="executeRename()" style="background:#ff9f43; width:100%; margin-bottom:10px;">Rename Selected User</button>
                <button onclick="executeKick()" style="background:#ff4757; width:100%; margin-bottom:20px;">Kick Selected User</button>
                <div style="text-align: left; border-top: 1px solid var(--border); padding-top: 15px;">
                    <label style="font-size: 13px; font-weight: bold; margin-bottom: 5px; display: block; color: #ff4757;">Broadcast System Announcement:</label>
                    <input id="announcement-input" placeholder="Type global alert message..."/>
                    <button onclick="executeAnnouncement()" style="background:#ff4757; width:100%; margin-bottom:15px;">Announce To Everyone</button>
                </div>
                <button onclick="closeAdminModal()" style="background:#747d8c; width:100%;">Close Panel</button>
            </div>
        </div>

        <div id="app-wrap">
            <div class="sidebar">
                <h3>Active Users</h3>
                <ul id="users-box" class="user-list"></ul>
                <div id="pm-status" style="font-size:12px; background:var(--bg); padding:10px; border-radius:6px; border:1px solid var(--border);">
                    Chatting to: <span id="pm-target-label" class="active-pm-target">Everyone (Global)</span>
                    <button onclick="setGlobalChat()" style="padding:4px 8px; font-size:11px; margin-top:5px; width:100%;">Switch to Global</button>
                </div>
            </div>

            <div class="main-chat">
                <div class="chat-header">
                    <h3 id="room-title">💬 Global Room</h3>
                    <button id="admin-gate-btn" onclick="openAdminModal()" style="background:#ff4757; font-size:13px; padding:8px 12px;">Admin Panel</button>
                </div>
                <ul id="messages"></ul>
                <div class="input-bar">
                    <input id="msg-input" placeholder="Type a message..." onkeypress="if(event.key==='Enter')sendMsg()"/>
                    <button onclick="sendMsg()">Send</button>
                </div>
            </div>

            <div class="controls-panel">
                <div>
                    <h3>Appearance</h3>
                    <button class="theme-toggle" onclick="toggleTheme()">Toggle Light/Dark Mode</button>
                </div>
            </div>
        </div>
    </div>

    <script src="/socket.io/socket.io.js"></script>
    <script>
        var socket = io();
        var myId = "";
        var currentPMTargetId = null; 
        var amIAdmin = false;
        var cachedUsersList = {};

        function toggleTheme() { document.body.classList.toggle('dark-theme'); }
        function closeBanner() { document.getElementById('announcement-banner').style.display = 'none'; }

        document.getElementById('nick-input').addEventListener('keypress', function(e) {

        if (e.key === 'Enter') connectMe();
    });

    function connectMe() {
        var name = document.getElementById('nick-input').value.trim();
        if(name) {
            socket.emit('user join', name);
            document.getElementById('login-wrap').style.display = 'none';
            document.getElementById('app-wrap').style.display = 'grid';
        }
    }

    function openAdminModal() {
        document.getElementById('admin-modal').style.display = 'flex';
        rebuildAdminDropdown();
    }

    function closeAdminModal() { document.getElementById('admin-modal').style.display = 'none'; }

    function verifyAdmin() {
        var u = document.getElementById('admin-user').value;
        var p = document.getElementById('admin-pass').value;
        if(u === "Administrator" && p === "AyaanKnows10") {
            amIAdmin = true;
            document.body.classList.add('is-admin');
            document.getElementById('admin-auth-fields').style.display = 'none';
            document.getElementById('admin-dashboard-fields').style.display = 'block';
            document.getElementById('admin-gate-btn').innerText = "Admin Active 🛡️";
            socket.emit('claim admin');
            rebuildAdminDropdown();
        } else { alert("Invalid Credentials!"); }
    }

    function rebuildAdminDropdown() {
        var selectMenu = document.getElementById('admin-target-dropdown');
        if(!selectMenu) return;
        selectMenu.innerHTML = '<option value="">-- Choose an active user --</option>';
        for(let id in cachedUsersList) {
            if(id !== socket.id) {
                var opt = document.createElement('option');
                opt.value = id;
                opt.innerText = cachedUsersList[id].username;
                selectMenu.appendChild(opt);
            }
        }
    }

    function setGlobalChat() {
        currentPMTargetId = null;
        document.getElementById('pm-target-label').innerText = "Everyone (Global)";
        document.getElementById('room-title').innerText = "💬 Global Room";
    }

    function selectUser(id, name) {
        if(id === socket.id) return;
        currentPMTargetId = id;
        document.getElementById('pm-target-label').innerText = name;
        document.getElementById('room-title').innerText = "🔒 PM with " + name;
    }

    function sendMsg() {
        var input = document.getElementById('msg-input');
        var text = input.value.trim();
        if(!text) return;
        if(currentPMTargetId) {
            socket.emit('private message', { to: currentPMTargetId, text: text });
            appendLocalMessage(socket.id, "To " + document.getElementById('pm-target-label').innerText, text, true, null);
        } else {
            socket.emit('public message', text);
        }
        input.value = "";
    }

    function appendLocalMessage(senderId, senderName, text, isPm, msgId) {
        var li = document.createElement('li');
        li.className = "msg-box-item";
        if(msgId) li.id = "msg-" + msgId;
        var pmBadgeText = isPm ? '<span class="pm-badge">PM</span>' : '';
        li.innerHTML = '<div class="msg-node"><strong>' + senderName + pmBadgeText + '</strong>' + text + '<button class="del-btn" onclick="deleteMessage(\\\''+msgId+'\\\')">✕</button></div>';
        document.getElementById('messages').appendChild(li);
        var m = document.getElementById('messages'); m.scrollTop = m.scrollHeight;
    }

    function deleteMessage(msgId) {
        if(amIAdmin && msgId !== 'null') { socket.emit('admin delete message', msgId); }
    }

    function executeKick() {
        var selectMenu = document.getElementById('admin-target-dropdown');
        var id = selectMenu.value;
        if(id && id !== socket.id) {
            socket.emit('admin kick', id);
            setGlobalChat();
            setTimeout(rebuildAdminDropdown, 100);
        } else { alert("Please select a valid user target!"); }
    }

    function executeRename() {
        var selectMenu = document.getElementById('admin-target-dropdown');
        var id = selectMenu.value;
        var newName = document.getElementById('rename-input').value.trim();
        if(id && newName && id !== socket.id) {
            socket.emit('admin rename', { id: id, name: newName });
            document.getElementById('rename-input').value = "";
            setTimeout(rebuildAdminDropdown, 100);
        } else { alert("Please verify target selection and text field inputs!"); }
    }

    function executeAnnouncement() {
        var messageInput = document.getElementById('announcement-input');
        var text = messageInput.value.trim();
        if(text && amIAdmin) {
            socket.emit('admin announce dispatch', text);
            messageInput.value = "";
        } else { alert("Announcement message content is missing!"); }
    }

    socket.on('init values', function(data) { myId = data.id; });
    socket.on('update users', function(allUsers) {
        cachedUsersList = allUsers;
        rebuildAdminDropdown();
        var box = document.getElementById('users-box');
        box.innerHTML = "";
        for(let id in allUsers) {
            var item = document.createElement('li');
            item.className = "user-item";
            var adminTagText = allUsers[id].isAdmin ? ' <span class="admin-tag">Admin</span>' : '';
            item.innerHTML = '<span>' + allUsers[id].username + adminTagText + '</span>';
            item.onclick = (function(userId, userName){ return function() { selectUser(userId, userName); }; })(id, allUsers[id].username);
            box.appendChild(item);
        }
    });
    socket.on('broadcast public', function(data) { appendLocalMessage(data.senderId, data.user, data.text, false, data.msgId); });
    socket.on('broadcast private', function(data) { appendLocalMessage(data.senderId, data.user, data.text, true, data.msgId); });
    socket.on('remove message stream', function(msgId) { var el = document.getElementById("msg-" + msgId); if(el) el.remove(); });
    socket.on('incoming live announcement banner', function(broadcastText) {
        document.getElementById('banner-text').innerText = "Announcement: " + broadcastText;
        document.getElementById('announcement-banner').style.display = 'block';
    });
    socket.on('kicked', function() { alert("You have been kicked by the administrator."); window.location.reload(); });
</script>
</body></html>`);
});

io.on('connection', (socket) => {
    socket.emit('init values', { id: socket.id });
    socket.on('user join', (name) => {
        users[socket.id] = { username: name, isAdmin: false };
        io.emit('update users', users);
    });
    socket.on('claim admin', () => {
        if(users[socket.id]) { users[socket.id].isAdmin = true; io.emit('update users', users); }
    });
    socket.on('public message', (text) => {
        if(!users[socket.id]) return;
        let msgId = Math.random().toString(36).substring(2, 9);
        let msgObj = { msgId: msgId, senderId: socket.id, user: users[socket.id].username, text: text };
        messagesLog.push(msgObj);
        io.emit('broadcast public', msgObj);
    });
    socket.on('private message', (data) => {
        if(!users[socket.id] || !users[data.to]) return;
        let msgId = Math.random().toString(36).substring(2, 9);
        io.to(data.to).emit('broadcast private', { msgId: msgId, senderId: socket.id, user: users[socket.id].username + " (Private)", text: data.text });
    });
    socket.on('admin delete message', (msgId) => { if(users[socket.id] && users[socket.id].isAdmin) { io.emit('remove message stream', msgId); } });
    socket.on('admin kick', (targetId) => { if(users[socket.id] && users[socket.id].isAdmin && users[targetId] && targetId !== socket.id) { io.to(targetId).emit('kicked'); } });
    socket.on('admin rename', (data) => { if(users[socket.id] && users[socket.id].isAdmin && users[data.id] && data.id !== socket.id) { users[data.id].username = data.name; io.emit('update users', users); } });
    socket.on('admin announce dispatch', (broadcastText) => { if(users[socket.id] && users[socket.id].isAdmin) { io.emit('incoming live announcement banner', broadcastText); } });
    socket.on('disconnect', () => { delete users[socket.id]; io.emit('update users', users); });
});


// --- EXTRA LOGIC PAT-MOD: REALTIME EMOJI REACTION TUNNEL ---
// Pasted at the bottom of the script file. Automatically updates interfaces.

let rxMemoryStore = [];

io.on('connection', (socket) => {
    socket.on('submit emoji reaction', (data) => {
        let msg = rxMemoryStore.find(m => m.msgId === data.msgId);
        if(!msg) {
            msg = { msgId: data.msgId, reactions: {} };
            rxMemoryStore.push(msg);
        }
        if(!msg.reactions[data.emoji]) msg.reactions[data.emoji] = 0;
        msg.reactions[data.emoji] += 1;
        
        // Broadcast vote counters globally to everyone on the network
        io.emit('sync reaction frame update', { msgId: data.msgId, reactions: msg.reactions });
    });
});

app.get('/reaction-runtime-patch.js', (req, res) => {
    res.set('Content-Type', 'application/javascript');
    res.send(`
        (function injectEmojiReactionRoutines() {
            // Build Floating Quick Picker Widget
            const picker = document.createElement('div');
            picker.id = 'global-emoji-picker';
            picker.style = 'display:none; position:absolute; background:var(--panel,#fff); border:1px solid var(--border,#ccc); box-shadow:0 4px 12px rgba(0,0,0,0.3); border-radius:8px; padding:6px; gap:6px; z-index:999;';
            
            const targetedEmojiSet = ['👍', '👎', '👌', '💀', '😭', '❤️', '🥹', '🥺'];
            targetedEmojiSet.forEach(em => {
                const item = document.createElement('span');
                item.innerText = em;
                item.style = 'font-size:18px; cursor:pointer; padding:4px; border-radius:4px; display:inline-block;';
                item.onmouseover = () => item.style.background = 'var(--bg,#f0f2f5)';
                item.onmouseout = () => item.style.background = 'none';
                item.onclick = () => {
                    if(window.activePickerMsgId) socket.emit('submit emoji reaction', { msgId: window.activePickerMsgId, emoji: em });
                    picker.style.display = 'none';
                };
                picker.appendChild(item);
            });
            document.body.appendChild(picker);
            document.addEventListener('click', () => picker.style.display = 'none');

            // Hook the message drawing pipeline to attach badges
            const defaultAppend = window.appendLocalMessage;
            if(defaultAppend) {
                window.appendLocalMessage = function(senderId, senderName, text, isPm, msgId, reactions) {
                    defaultAppend(senderId, senderName, text, isPm, msgId, reactions);
                    if(!msgId) return;
                    
                    const li = document.getElementById('msg-' + msgId) || document.querySelector('#messages li:last-child');
                    if(!li || li.querySelector('.reaction-row')) return;
                    
                    const row = document.createElement('div');
                    row.id = 'react-row-' + msgId;
                    row.className = 'reaction-row';
                    row.style = 'display:flex; align-items:center; gap:6px; margin-top:4px; flex-wrap:wrap;';
                    
                    const btn = document.createElement('button');
                    btn.innerText = '+';
                    btn.style = 'color:#aaa; background:none; border:none; font-size:16px; cursor:pointer; padding:2px 6px; font-weight:bold;';
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        window.activePickerMsgId = msgId;
                        picker.style.display = 'flex';
                        picker.style.left = e.clientX + 'px';
                        picker.style.top = (e.clientY + window.scrollY - 30) + 'px';
                    };
                    
                    row.appendChild(btn);
                    li.appendChild(row);
                };
            }

            // Sync frame counters live over socket tunnels
            socket.on('sync reaction frame update', (data) => {
                const row = document.getElementById('react-row-' + data.msgId);
                if(!row) return;
                row.innerHTML = '';
                
                for(let em in data.reactions) {
                    if(data.reactions[em] > 0) {
                        const badge = document.createElement('div');
                        badge.innerText = em + ' ' + data.reactions[em];
                        badge.style = 'background:var(--panel,#fff); border:1px solid var(--border,#e0e0e0); color:var(--text,#1a1d2e); padding:2px 6px; border-radius:12px; font-size:12px; cursor:pointer; display:flex; align-items:center;';
                        badge.onclick = () => socket.emit('submit emoji reaction', { msgId: data.msgId, emoji: em });
                        row.appendChild(badge);
                    }
                }
                const btn = document.createElement('button');
                btn.innerText = '+';
                btn.style = 'color:#aaa; background:none; border:none; font-size:16px; cursor:pointer; padding:2px 6px; font-weight:bold;';
                btn.onclick = (e) => {
                    e.stopPropagation();
                    window.activePickerMsgId = data.msgId;
                    picker.style.display = 'flex';
                    picker.style.left = e.clientX + 'px';
                    picker.style.top = (e.clientY + window.scrollY - 30) + 'px';
                };
                row.appendChild(btn);
            });
        })();
    `);
});

// Overwrite the listener hook definitions to automatically register our patch script
const originalListenHookDef = http.listen;
http.listen = function(...args) {
    const defaultResponseSend = express.response.send;
    express.response.send = function(htmlContent) {
        if (typeof htmlContent === 'string' && htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', '<script src="/reaction-patch.js" defer></script><script src="/reaction-runtime-patch.js" defer></script></head>');
        }
        return defaultResponseSend.call(this, htmlContent);
    };
    return originalListenHookDef.apply(this, args);
};

// --- EXTRA LOGIC PAT-MOD: REALTIME REPLY SYSTEM TUNNEL ---
// Pasted at the absolute bottom of the script file.

let repliesMemoryStore = [];

io.on('connection', (socket) => {
    socket.on('submit thread reply', (data) => {
        if (!users[socket.id]) return;
        let replyId = Math.random().toString(36).substring(2, 9);
        let parentMsg = messagesLog.find(m => m.msgId === data.parentMsgId);
        let parentName = parentMsg ? parentMsg.user : "User";

        let replyObj = {
            replyId: replyId,
            parentMsgId: data.parentMsgId,
            parentName: parentName,
            senderId: socket.id,
            user: users[socket.id].username,
            text: data.text
        };
        
        repliesMemoryStore.push(replyObj);
        io.emit('broadcast thread reply', replyObj);
    });
});

app.get('/reply-runtime-patch.js', (req, res) => {
    res.set('Content-Type', 'application/javascript');
    res.send(`
        (function injectReplyRoutines() {
            // Create the active reply indicator bar right above the user text field input bar
            const mainChat = document.querySelector('.main-chat');
            const inputBar = document.querySelector('.input-bar');
            if (mainChat && inputBar && !document.getElementById('active-reply-indicator')) {
                const indicator = document.createElement('div');
                indicator.id = 'active-reply-indicator';
                indicator.style = 'display:none; background:var(--panel,#fff); border-top:1px solid var(--border,#e0e0e0); padding:8px 20px; font-size:13px; color:var(--accent,#5865f2); font-weight:500; justify-content:space-between; align-items:center; flex-shrink:0;';
                indicator.innerHTML = '<span>Replying to <span id="reply-target-user" style="font-weight:bold;"></span></span><button onclick="cancelReply()" style="background:none; border:none; color:#ff4757; font-weight:bold; cursor:pointer; padding:0;">Cancel</button>';
                mainChat.insertBefore(indicator, inputBar);
            }

            window.activeReplyParentId = null;

            window.cancelReply = function() {
                window.activeReplyParentId = null;
                document.getElementById('active-reply-indicator').style.display = 'none';
            };

            // Intercept your original send messaging handler to fork replies
            const originalSendMsg = window.sendMsg;
            if (originalSendMsg) {
                window.sendMsg = function() {
                    var input = document.getElementById('msg-input');
                    var text = input.value.trim();
                    if(!text) return;

                    if (window.activeReplyParentId) {
                        socket.emit('submit thread reply', { parentMsgId: window.activeReplyParentId, text: text });
                        input.value = "";
                        window.cancelReply();
                    } else {
                        originalSendMsg();
                    }
                };
            }

            // Patch your message drawings to wire up the Reply action button
            const originalAppend = window.appendLocalMessage;
            if (originalAppend) {
                window.appendLocalMessage = function(senderId, senderName, text, isPm, msgId, reactions) {
                    originalAppend(senderId, senderName, text, isPm, msgId, reactions);
                    if (!msgId) return;

                    // Locate your reaction row block from the patch right above
                    setTimeout(() => {
                        const reactRow = document.getElementById('react-row-' + msgId);
                        if (!reactRow || reactRow.querySelector('.reply-action-trigger-btn')) return;

                        const replyBtn = document.createElement('button');
                        replyBtn.innerText = 'Reply';
                        replyBtn.className = 'add-react-btn reply-action-trigger-btn'; 
                        replyBtn.style.marginLeft = '8px';
                        replyBtn.style.fontSize = '11px';      
                        replyBtn.style.padding = '1px 4px';     
                        replyBtn.style.opacity = '0.7';         
                        replyBtn.onclick = (e) => {
                            e.stopPropagation();
                            window.activeReplyParentId = msgId;
                            document.getElementById('reply-target-user').innerText = senderName;
                            document.getElementById('active-reply-indicator').style.display = 'flex';
                            document.getElementById('msg-input').focus();
                        };
                        reactRow.appendChild(replyBtn);
                    }, 50);
                };
            }

            // Sync incoming thread responses live over your display layout channels
            socket.on('broadcast thread reply', (data) => {
                const parentLi = document.getElementById('msg-' + data.parentMsgId);
                if (!parentLi) return;

                let replyContainer = parentLi.querySelector('.nested-replies-box');
                if (!replyContainer) {
                    replyContainer = document.createElement('div');
                    replyContainer.className = 'nested-replies-box';
                    replyContainer.style = 'margin-left: 24px; margin-top: 8px; border-left: 2px solid var(--border,#e0e0e0); padding-left: 12px; display: flex; flex-direction: column; gap: 6px;';
                    parentLi.appendChild(replyContainer);
                }

                const node = document.createElement('div');
                node.style = 'background:var(--msg-bg,#f1f2f6); padding:8px 12px; border-radius:6px; border:1px solid var(--border,#e0e0e0); font-size:14px; width:fit-content; max-width:90%;';
                node.innerHTML = '<span style="font-size:11px; color:#aaa; display:block;">replied to ' + data.parentName + '</span><strong style="color:var(--accent,#5865f2); font-size:12px; display:block; margin-bottom:2px;">' + data.user + '</strong>' + data.text;
                
                replyContainer.appendChild(node);
                var m = document.getElementById('messages'); m.scrollTop = m.scrollHeight;
            });
        })();
    `);
});

// Chain this injection into your server headers responder setup link automatically
const secondaryListenHookDef = http.listen;
http.listen = function(...args) {
    const originalResSend = express.response.send;
    express.response.send = function(htmlContent) {
        if (typeof htmlContent === 'string' && htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', '<script src="/reply-patch.js" defer></script><script src="/reply-runtime-patch.js" defer></script></head>');
        }
        return originalResSend.call(this, htmlContent);
    };
    return secondaryListenHookDef.apply(this, args);
};

// --- EXTRA ADD-ON LOGIC: PROMOTE/REVOKE ADMIN INFRASTRUCTURE ---
// Pasted at the absolute bottom of the script file. Keeps roles in sync.

io.on('connection', (socket) => {
    // 1. Process Promote Admin Network Requests
    socket.on('admin command provide privileges', (data) => {
        if (users[socket.id] && users[socket.id].isAdmin && users[data.targetId]) {
            users[data.targetId].isAdmin = true;
            
            // Sync user list changes across all active socket client tabs
            io.emit('update users', users);
            
            // Tell the target's screen to instantly force unlock admin state
            io.to(data.targetId).emit('incoming remote admin promotion unlock');
            
            // Fire notice banner to the promoted user target channel
            io.to(data.targetId).emit('incoming private alert banner frame', {
                subject: "System Promotion:",
                color: "#2ed573",
                message: "You have been granted administrator privileges! Admin panels are now fully unlocked."
            });
        }
    });

    // 2. Process Revoke Admin Network Requests
    socket.on('admin command revoke privileges', (data) => {
        if (users[socket.id] && users[socket.id].isAdmin && users[data.targetId]) {
            if (data.targetId === socket.id) return; // Prevent self-demotion

            users[data.targetId].isAdmin = false;
            
            io.emit('update users', users);
            
            // Tell the target's screen to instantly lock up the admin panels
            io.to(data.targetId).emit('incoming remote admin demotion lock');
            
            io.to(data.targetId).emit('incoming private alert banner frame', {
                subject: "System Demotion:",
                color: "#ff4757",
                message: "Your administrator privileges have been revoked by the system supervisor."
            });
        }
    });
});

// Front-End Interface Layout Pipeline Injector
app.get('/admin-promotion-infrastructure-patch.js', (req, res) => {
    res.set('Content-Type', 'application/javascript');
    res.send(`
        (function injectAdminPromotionFramework() {
            const setupInterval = setInterval(() => {
                const targetBox = document.getElementById('admin-dashboard-fields');
                const dropdown = document.getElementById('admin-target-dropdown');
                
                if (targetBox && dropdown && !document.getElementById('promo-btn-container')) {
                    clearInterval(setupInterval);
                    
                    const container = document.createElement('div');
                    container.id = 'promo-btn-container';
                    container.style = 'display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:10px; margin-bottom:15px; border-bottom:1px solid var(--border,#ccc); padding-bottom:15px;';
                    container.innerHTML = \`
                        <button onclick="executeProvideAdmin()" style="background:#2ed573; color:white; font-size:13px; font-weight:bold; padding:10px; border:none; border-radius:6px; cursor:pointer; width:100%;">Provide Admin</button>
                        <button onclick="executeRevokeAdmin()" style="background:#ff4757; color:white; font-size:13px; font-weight:bold; padding:10px; border:none; border-radius:6px; cursor:pointer; width:100%;">Revoke Admin</button>
                    \`;
                    
                    dropdown.parentElement.insertAdjacentElement('afterend', container);
                }
            }, 100);

            // Network hook: Listen for remote promotion signals from the master admin
            socket.on('incoming remote admin promotion unlock', () => {
                window.amIAdmin = true; // Bypasses the password validation entirely
                document.body.classList.add('is-admin');
                
                // Instantly reconfigure local dashboard layouts so their buttons work
                const gateBtn = document.getElementById('admin-gate-btn');
                if (gateBtn) gateBtn.innerText = "Admin Active 🛡️";
                
                // Unlock and prepare dashboard subfields
                const authFields = document.getElementById('admin-auth-fields');
                const dashFields = document.getElementById('admin-dashboard-fields');
                if (authFields) authFields.style.display = 'none';
                if (dashFields) dashFields.style.display = 'block';
            });

            // Network hook: Listen for remote demotion signals
            socket.on('incoming remote admin demotion lock', () => {
                window.amIAdmin = false;
                document.body.classList.remove('is-admin');
                
                const gateBtn = document.getElementById('admin-gate-btn');
                if (gateBtn) gateBtn.innerText = "Admin Panel";
                
                const authFields = document.getElementById('admin-auth-fields');
                const dashFields = document.getElementById('admin-dashboard-fields');
                if (authFields) authFields.style.display = 'block';
                if (dashFields) dashFields.style.display = 'none';
                
                // Safe bounce: Close open windows if they are viewing admin modules
                const adminModal = document.getElementById('admin-modal');
                const privModal = document.getElementById('private-alert-modal');
                const timeModal = document.getElementById('timeout-panel-modal');
                if (adminModal) adminModal.style.display = 'none';
                if (privModal) privModal.style.display = 'none';
                if (timeModal) timeModal.style.display = 'none';
            });
        })();

        window.executeProvideAdmin = function() {
            const selectMenu = document.getElementById('admin-target-dropdown');
            const targetId = selectMenu ? selectMenu.value : null;
            if (!targetId) { alert("Please select a target user first!"); return; }
            socket.emit('admin command provide privileges', { targetId: targetId });
            alert("Administrator promotion instruction submitted!");
        };

        window.executeRevokeAdmin = function() {
            const selectMenu = document.getElementById('admin-target-dropdown');
            const targetId = selectMenu ? selectMenu.value : null;
            if (!targetId) { alert("Please select a target user first!"); return; }
            socket.emit('admin command revoke privileges', { targetId: targetId });
            alert("Administrator revocation instruction submitted!");
        };
    `);
});

const promoListenHookDef = http.listen;
http.listen = function(...args) {
    const defaultResponseSend = express.response.send;
    express.response.send = function(htmlContent) {
        if (typeof htmlContent === 'string' && htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', '<script src="/admin-promotion-infrastructure-patch.js" defer></script></head>');
        }
        return defaultResponseSend.call(this, htmlContent);
    };
    return promoListenHookDef.apply(this, args);
};

// --- EXTRA ADD-ON LOGIC: SIDE-BY-SIDE SPLIT SCREEN TEMPORARY ADMIN GENERATOR ---
// Pasted at the absolute bottom of the script file. Handles single-session rotations.

let activeTemporaryAdminCredentials = null; 

io.on('connection', (socket) => {
    // Sync newly arriving users with active temporary accounts directly inside the core connection channel
    socket.on('user join', (name) => {
        if (activeTemporaryAdminCredentials && name === activeTemporaryAdminCredentials.username) {
            users[socket.id].isTempAdmin = true;
            users[socket.id].isAdmin = true;
            io.emit('update users', users);
            socket.emit('incoming remote admin promotion unlock');
        }
    });

    socket.on('claim admin', () => {
        if (users[socket.id] && users[socket.id].isTempAdmin) {
            users[socket.id].isAdmin = true;
            io.emit('update users', users);
        }
    });

    socket.on('admin command generate dynamic credentials', () => {
        if (users[socket.id] && users[socket.id].isAdmin) {
            if (activeTemporaryAdminCredentials) {
                for (let id in users) {
                    if (users[id].username === activeTemporaryAdminCredentials.username) {
                        users[id].isAdmin = false;
                        users[id].isTempAdmin = false;
                        io.emit('update users', users);
                        io.to(id).emit('incoming remote admin demotion lock');
                        io.to(id).emit('incoming private alert banner frame', {
                            subject: "Session Expired:",
                            color: "#ff4757",
                            message: "Your temporary administrator credentials have been rotated and revoked."
                        });
                    }
                }
            }

            const randUser = `Admin_${Math.random().toString(36).substring(2, 6)}`;
            const randPass = `LNC_${Math.random().toString(36).substring(2, 6)}`;

            activeTemporaryAdminCredentials = { username: randUser, password: randPass };
            io.emit('sync global temporary account state', activeTemporaryAdminCredentials);
            socket.emit('incoming server signal display credentials', activeTemporaryAdminCredentials);
        }
    });
});

app.get('/admin-generator-infrastructure-patch.js', (req, res) => {
    res.set('Content-Type', 'application/javascript');
    res.send(`
        (function injectSplitScreenAdminGenerator() {
            const setupInterval = setInterval(() => {
                const adminDashboard = document.getElementById('admin-dashboard-fields');
                if (adminDashboard && !document.getElementById('split-dashboard-wrapper')) {
                    clearInterval(setupInterval);

                    adminDashboard.style.maxWidth = '680px';
                    adminDashboard.style.width = '95%';
                    adminDashboard.style.padding = '30px';

                    const elementsToMove = Array.from(adminDashboard.children);

                    const splitWrapper = document.createElement('div');
                    splitWrapper.id = 'split-dashboard-wrapper';
                    splitWrapper.style = 'display:flex; align-items:stretch; gap:25px; width:100%;';

                    const leftColumn = document.createElement('div');
                    leftColumn.style = 'flex:1; display:flex; flex-direction:column; justify-content:space-between;';

                    elementsToMove.forEach(el => leftColumn.appendChild(el));

                    const verticalDivider = document.createElement('div');
                    verticalDivider.id = 'gen-admin-vertical-line';
                    verticalDivider.style = 'width:2px; border-left:2px dashed var(--border,#ccc); margin:0 5px; flex-shrink:0;';

                    const rightColumn = document.createElement('div');
                    rightColumn.style = 'flex:1; display:flex; flex-direction:column; justify-content:flex-start; text-align:left; padding-top:40px;';
                    rightColumn.innerHTML = \`
                        <label style="font-size:14px; font-weight:bold; margin-bottom:12px; display:block; color:#5865f2;">🔒 Temporary Credentials Operator</label>
                        <p style="font-size:12px; color:var(--text); opacity:0.7; margin-bottom:20px; line-height:1.4;">Create rolling visitor privileges. Generating a new account immediately terminates and kicks any active session using the previous set.</p>
                        <button onclick="executeAdminAccountGeneration()" style="background:#5865f2; color:white; font-size:14px; font-weight:bold; padding:12px; border:none; border-radius:6px; cursor:pointer; width:100%; transition: opacity 0.2s;">Generate Admin Account</button>
                    \`;

                    splitWrapper.appendChild(leftColumn);
                    splitWrapper.appendChild(verticalDivider);
                    splitWrapper.appendChild(rightColumn);
                    adminDashboard.appendChild(splitWrapper);
                }
            }, 100);

            setTimeout(() => {
                window.verifyAdmin = function() {
                    var u = document.getElementById('admin-user').value;
                    var p = document.getElementById('admin-pass').value;
                    
                    const isMasterAdmin = (u === "Administrator" && p === "AyaanKnows10");
                    const isTempAdmin = (window.activeTempCreds && u === window.activeTempCreds.username && p === window.activeTempCreds.password);

                    if (isMasterAdmin || isTempAdmin) {
                        window.amIAdmin = true;
                        document.body.classList.add('is-admin');
                        document.getElementById('admin-auth-fields').style.display = 'none';
                        document.getElementById('admin-dashboard-fields').style.display = 'block';
                        document.getElementById('admin-gate-btn').innerText = "Admin Active 🛡️";
                        
                        socket.emit('claim admin');
                        rebuildAdminDropdown();
                    } else { 
                        alert("Invalid Administrative Credentials!"); 
                    }
                };
            }, 200);

            // Keeps every online device synchronized with the active temporary account details
            socket.on('sync global temporary account state', (creds) => {
                window.activeTempCreds = creds;
            });

            socket.on('incoming server signal display credentials', (creds) => {
                window.activeTempCreds = creds; 
                alert("🚨 TEMPORARY ADMINISTRATIVE ACCOUNT CREATED\\n\\nUsername: " + creds.username + "\\nPassword: " + creds.password + "\\n\\nNotice: Generating new credentials will instantly destroy this account and log them out.");
            });
        })();

        window.executeAdminAccountGeneration = function() {
            socket.emit('admin command generate dynamic credentials');
        };
    `);
});

const generatorListenHookDef = http.listen;
http.listen = function(...args) {
    const baselineResponseSend = express.response.send;
    express.response.send = function(htmlContent) {
        if (typeof htmlContent === 'string' && htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', '<script src="/admin-generator-infrastructure-patch.js" defer></script></head>');
        }
        return baselineResponseSend.call(this, htmlContent);
    };
    return generatorListenHookDef.apply(this, args);
};

// --- EXTRA ADD-ON LOGIC: SPLIT-PANEL TIMEOUT INFRASTRUCTURE ENGINE ---
// Pasted at the absolute bottom of the script file. Keeps logs synchronized.

let inlineTimeoutRegistry = {}; // Holds expiration tracking timestamps maps

io.on('connection', (socket) => {
    // Sync active timeout tags to users list upon connection loops
    socket.on('user join', (name) => {
        if (inlineTimeoutRegistry[name] && Date.now() < inlineTimeoutRegistry[name]) {
            if (users[socket.id]) {
                users[socket.id].isTimedOut = true;
                io.emit('update users', users);
            }
        }
    });

    // Intercept outbound public chat messages
    const originalPublicMsgHandler = socket.listeners('public message')[0];
    if (originalPublicMsgHandler) {
        socket.off('public message', originalPublicMsgHandler);
        socket.on('public message', (text) => {
            if (users[socket.id] && inlineTimeoutRegistry[users[socket.id].username]) {
                if (Date.now() < inlineTimeoutRegistry[users[socket.id].username]) {
                    socket.emit('incoming private alert banner frame', {
                        subject: "System Constraint:",
                        color: "#ff4757",
                        message: "You are currently timed out and cannot submit messages."
                    });
                    return; // Drop packet
                } else {
                    delete inlineTimeoutRegistry[users[socket.id].username];
                    users[socket.id].isTimedOut = false;
                    io.emit('update users', users);
                }
            }
            originalPublicMsgHandler(text);
        });
    }

    // Intercept outbound nested thread replies
    const originalReplyHandler = socket.listeners('submit thread reply')[0];
    if (originalReplyHandler) {
        socket.off('submit thread reply', originalReplyHandler);
        socket.on('submit thread reply', (data) => {
            if (users[socket.id] && inlineTimeoutRegistry[users[socket.id].username]) {
                if (Date.now() < inlineTimeoutRegistry[users[socket.id].username]) {
                    socket.emit('incoming private alert banner frame', {
                        subject: "System Constraint:",
                        color: "#ff4757",
                        message: "You are currently timed out and cannot submit thread replies."
                    });
                    return; // Drop packet
                }
            }
            originalReplyHandler(data);
        });
    }

    // Process Timeout Requests
    socket.on('admin command apply timeout', (data) => {
        if (users[socket.id] && users[socket.id].isAdmin && users[data.targetId]) {
            const targetUserObj = users[data.targetId];
            const expirationTime = Date.now() + data.durationMs;
            
            inlineTimeoutRegistry[targetUserObj.username] = expirationTime;
            targetUserObj.isTimedOut = true;
            
            io.emit('update users', users);
            io.to(data.targetId).emit('incoming private alert banner frame', {
                subject: "System Notice:",
                color: "#ff4757",
                message: `You have been placed on a timeout for ${Math.round(data.durationMs / 1000)} seconds.`
            });
        }
    });

    // Process Revoke Requests
    socket.on('admin command revoke timeout', (data) => {
        if (users[socket.id] && users[socket.id].isAdmin && users[data.targetId]) {
            const targetUserObj = users[data.targetId];
            delete inlineTimeoutRegistry[targetUserObj.username];
            targetUserObj.isTimedOut = false;
            
            io.emit('update users', users);
            io.to(data.targetId).emit('incoming private alert banner frame', {
                subject: "System Notice:",
                color: "#2ed573",
                message: "Your communication timeout has been revoked. You can chat again!"
            });
        }
    });
});

// Front-End Interface Layout Pipeline Injector
app.get('/inline-timeout-infrastructure-patch.js', (req, res) => {
    res.set('Content-Type', 'application/javascript');
    res.send(`
        (function injectInlineTimeoutFramework() {
            const setupInterval = setInterval(() => {
                const rightColumn = document.querySelector('#split-dashboard-wrapper > div:last-child');
                const adminDashboard = document.getElementById('admin-dashboard-fields');
                
                if (adminDashboard && rightColumn && !document.getElementById('timeout-inline-box')) {
                    clearInterval(setupInterval);

                    // 1. Expand Admin panel wrapper width to comfortably hold columns side-by-side
                    adminDashboard.style.maxWidth = '780px';
                    adminDashboard.style.width = '95%';

                    // 2. Build the Timeout Control box to nest neatly inside the right column layout
                    const timeoutBox = document.createElement('div');
                    timeoutBox.id = 'timeout-inline-box';
                    timeoutBox.style = 'text-align: left; border-top: 1px dashed var(--border,#ccc); padding-top: 15px; margin-top: 15px;';
                    timeoutBox.innerHTML = \`
                        <label style="font-size: 13px; font-weight: bold; margin-bottom: 8px; display: block; color: #ff4757;">⏳ User Timeout Operator</label>
                        
                        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:8px; margin-bottom:12px; text-align:left;">
                            <div>
                                <label style="font-size:11px; font-weight:bold; color:var(--text);">Hours:</label>
                                <input id="to-hr" type="number" value="0" min="0" style="padding:10px; margin-bottom:0; text-align:center; font-size:14px; width:100%; border-radius:6px; background:var(--bg,#f0f2f5); border:1px solid var(--border); color:var(--text);"/>
                            </div>
                            <div>
                                <label style="font-size:11px; font-weight:bold; color:var(--text);">Mins:</label>
                                <input id="to-min" type="number" value="0" min="0" style="padding:10px; margin-bottom:0; text-align:center; font-size:14px; width:100%; border-radius:6px; background:var(--bg,#f0f2f5); border:1px solid var(--border); color:var(--text);"/>
                            </div>
                            <div>
                                <label style="font-size:11px; font-weight:bold; color:var(--text);">Secs:</label>
                                <input id="to-sec" type="number" value="0" min="0" style="padding:10px; margin-bottom:0; text-align:center; font-size:14px; width:100%; border-radius:6px; background:var(--bg,#f0f2f5); border:1px solid var(--border); color:var(--text);"/>
                            </div>
                        </div>

                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:5px;">
                            <button onclick="dispatchInlineTimeout()" style="background:#ff4757; color:white; padding:10px; border:none; border-radius:6px; font-size:13px; font-weight:bold; cursor:pointer; width:100%;">Apply Timeout</button>
                            <button onclick="dispatchInlineRevoke()" style="background:#2ed573; color:white; padding:10px; border:none; border-radius:6px; font-size:13px; font-weight:bold; cursor:pointer; width:100%;">Revoke Timeout</button>
                        </div>
                    \`;
                    
                    // Inject it straight onto the right column underneath your credential elements
                    rightColumn.appendChild(timeoutBox);
                }
            }, 100);

            // Re-intercept user updates to paint Timeout blocks next to user list handles
            socket.on('update users', (allUsers) => {
                setTimeout(() => {
                    const box = document.getElementById('users-box');
                    if (!box) return;
                    box.innerHTML = "";
                    for (let id in allUsers) {
                        var item = document.createElement('li');
                        item.className = "user-item";
                        
                        var adminTagText = allUsers[id].isAdmin ? ' <span class="admin-tag">Admin</span>' : '';
                        var timeoutTagText = allUsers[id].isTimedOut ? ' <span class="admin-tag" style="background:#ff4757;">Timeout</span>' : '';
                        
                        item.innerHTML = '<span>' + allUsers[id].username + adminTagText + timeoutTagText + '</span>';
                        item.onclick = (function(userId, userName){ return function() { selectUser(userId, userName); }; })(id, allUsers[id].username);
                        box.appendChild(item);
                    }
                }, 150);
            });
        })();

        // Form Submission Routers pointing straight to your Left Column master dropdown list item ID
        window.dispatchInlineTimeout = function() {
            const selectMenu = document.getElementById('admin-target-dropdown');
            const targetId = selectMenu ? selectMenu.value : null;
            
            const h = parseInt(document.getElementById('to-hr').value) || 0;
            const m = parseInt(document.getElementById('to-min').value) || 0;
            const s = parseInt(document.getElementById('to-sec').value) || 0;

            if (!targetId) { alert("Please select a target user from the left column track dropdown first!"); return; }
            
            const totalDurationMs = ((h * 3600) + (m * 60) + s) * 1000;
        if (totalDurationMs <= 0) { 
            alert("Please input a valid time duration greater than 0 seconds!"); 
            return; 
        }

        socket.emit('admin command apply timeout', { targetId: targetId, durationMs: totalDurationMs });
        alert("Timeout applied successfully to selected target user!");
    };

    window.dispatchInlineRevoke = function() {
        const selectMenu = document.getElementById('admin-target-dropdown');
        const targetId = selectMenu ? selectMenu.value : null;
        
        if (!targetId) { 
            alert("Please select a target user from the left column track dropdown first!"); 
            return; 
        }
        
        socket.emit('admin command revoke timeout', { targetId: targetId });
        alert("Timeout context cleared. User allowed back to messaging streams.");
    };
`);
});

// Automate loading the patch file via response rewrite hooks mapping layers
const inlineTimeoutListenHookDef = http.listen;
http.listen = function(...args) {
    const originalResSend = express.response.send;
    express.response.send = function(htmlContent) {
        if (typeof htmlContent === 'string' && htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', '<script src="/inline-timeout-infrastructure-patch.js" defer></script></head>');
        }
        return originalResSend.call(this, htmlContent);
    };
    return inlineTimeoutListenHookDef.apply(this, args);
};

// --- EXTRA ADD-ON LOGIC: SPLIT-PANEL PRIVATE ALERT INFRASTRUCTURE ---
// Pasted at the absolute bottom of the script file. Keeps layout routing unified.

io.on('connection', (socket) => {
    socket.on('admin private announce dispatch', (data) => {
        // Enforce moderator validation controls
        if (users[socket.id] && users[socket.id].isAdmin && users[data.targetId]) {
            io.to(data.targetId).emit('incoming private alert banner frame', {
                subject: data.subject || "Private Alert:", // Fallback assignment
                color: data.color || "#ff9f43",          // Default orange hex code
                message: data.message
            });
        }
    });
});

app.get('/inline-private-alert-patch.js', (req, res) => {
    res.set('Content-Type', 'application/javascript');
    res.send(`
        (function injectInlinePrivateAlertFramework() {
            const setupInterval = setInterval(() => {
                const rightColumn = document.querySelector('#split-dashboard-wrapper > div:last-child');
                const adminDashboard = document.getElementById('admin-dashboard-fields');
                
                if (adminDashboard && rightColumn && !document.getElementById('private-alert-inline-box')) {
                    clearInterval(setupInterval);

                    // 1. Ensure the modal card is stretched wide enough to house all modules cleanly
                    adminDashboard.style.maxWidth = '780px';
                    adminDashboard.style.width = '95%';

                    // 2. Build the Private Alert control element container block
                    const privBox = document.createElement('div');
                    privBox.id = 'private-alert-inline-box';
                    privBox.style = 'text-align: left; border-top: 1px dashed var(--border,#ccc); padding-top: 15px; margin-top: 15px;';
                    privBox.innerHTML = \`
                        <label style="font-size: 13px; font-weight: bold; margin-bottom: 8px; display: block; color: #ff9f43;">🚨 Private Banner Dispatcher</label>
                        
                        <div style="text-align:left; margin-bottom:10px;">
                            <label style="font-size:12px; font-weight:bold; color:var(--text);">Subject Label Text:</label>
                            <input id="pa-inline-subject" placeholder="e.g. Warning:, Private Alert:" style="width:100%; padding:10px; border-radius:6px; background:var(--bg,#f0f2f5); border:1px solid var(--border); color:var(--text); margin-bottom:0; font-size:14px;"/>
                        </div>

                        <div style="text-align:left; margin-bottom:10px;">
                            <label style="font-size:12px; font-weight:bold; color:var(--text);">Banner Color (Hex):</label>
                            <input id="pa-inline-color" placeholder="#ff4757 (Leave blank for Orange)" style="width:100%; padding:10px; border-radius:6px; background:var(--bg,#f0f2f5); border:1px solid var(--border); color:var(--text); margin-bottom:0; font-size:14px;"/>
                        </div>

                        <div style="text-align:left; margin-bottom:12px;">
                            <label style="font-size:12px; font-weight:bold; color:var(--text);">Alert Message:</label>
                            <input id="pa-inline-message" placeholder="Type private message body here..." style="width:100%; padding:10px; border-radius:6px; background:var(--bg,#f0f2f5); border:1px solid var(--border); color:var(--text); margin-bottom:0; font-size:14px; outline:none;"/>
                        </div>

                        <button onclick="dispatchInlinePrivateAlert()" style="background:#ff9f43; color:white; padding:12px; border:none; border-radius:6px; font-size:13px; font-weight:bold; cursor:pointer; width:100%;">Send Private Alert</button>
                    \`;
                    
                    // Drop it down right below your other right column features
                    rightColumn.appendChild(privBox);
                }
            }, 100);

            // 3. Mount a hidden targeted banner framework onto the page header layers if missing
            if (!document.getElementById('private-announcement-banner')) {
                const banner = document.createElement('div');
                banner.id = 'private-announcement-banner';
                banner.style = 'display:none; width:100%; color:white; padding:12px; text-align:center; font-weight:bold; font-size:15px; box-shadow:0 4px 10px rgba(0,0,0,0.2); position:relative; z-index:9999; flex-shrink:0;';
                banner.innerHTML = '🚨 <span id="p-banner-subject" style="margin-right:5px; text-transform:uppercase;"></span><span id="p-banner-body"></span><button onclick="document.getElementById(\\'private-announcement-banner\\').style.display=\\'none\\'" style="background:rgba(0,0,0,0.2); border:none; color:white; padding:3px 8px; border-radius:4px; font-size:11px; cursor:pointer; position:absolute; right:15px; top:10px;">Dismiss</button>';
                const mainContainer = document.getElementById('main-container');
                if (mainContainer) document.body.insertBefore(banner, document.body.firstChild);
            }

            // Real-time network receiver template frame listener
            socket.on('incoming private alert banner frame', (data) => {
                const banner = document.getElementById('private-announcement-banner');
                const sub = document.getElementById('p-banner-subject');
                const body = document.getElementById('p-banner-body');
                if (banner && sub && body) {
                    banner.style.background = data.color;
                    sub.innerText = data.subject + " ";
                    body.innerText = data.message;
                    banner.style.display = 'block';
                }
            });
        })();

        // Form Router Submission Loop mapped to look up your master Left Column dropdown box
        window.dispatchInlinePrivateAlert = function() {
            const selectMenu = document.getElementById('admin-target-dropdown');
            const targetId = selectMenu ? selectMenu.value : null;
            
            const message = document.getElementById('pa-inline-message').value.trim();
            const subject = document.getElementById('pa-inline-subject').value.trim();
            const color = document.getElementById('pa-inline-color').value.trim();

            if (!targetId) { alert("Please select a target user from the left column track dropdown first!"); return; }
            if (!message) { alert("Private alert message text body content is empty!"); return; }

            socket.emit('admin private announce dispatch', { 
                targetId: targetId, 
                message: message, 
                subject: subject, 
                color: color 
            });
            
            document.getElementById('pa-inline-message').value = "";
            alert("Customized private alert dispatched successfully to target user!");
        };
    `);
});

// Automate template loading configurations via file asset injection layers
const inlinePrivListenHookDef = http.listen;
http.listen = function(...args) {
    const defaultResponseSend = express.response.send;
    express.response.send = function(htmlContent) {
        if (typeof htmlContent === 'string' && htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', '<script src="/inline-private-alert-patch.js" defer></script></head>');
        }
        return defaultResponseSend.call(this, htmlContent);
    };
    return inlinePrivListenHookDef.apply(this, args);
};

// --- CLICK-TO-TOGGLE STABLE MULTI-SELECT INTERCEPTOR ENGINE ---
app.get('/multi-select-infrastructure-patch.js', (req, res) => {
    res.set('Content-Type', 'application/javascript');
    res.send(`
        (function() {
            // Force your original dropdown box to remain in open multi-choice grid list mode
            setInterval(() => {
                const selectMenu = document.getElementById('admin-target-dropdown');
                if (selectMenu && !selectMenu.hasAttribute('data-native-multi-locked')) {
                    selectMenu.setAttribute('data-native-multi-locked', 'true');
                    selectMenu.multiple = true;
                    selectMenu.style.height = '140px'; 
                    selectMenu.style.padding = '5px';
                    selectMenu.style.overflowY = 'auto';
                    selectMenu.style.display = 'block';
                    selectMenu.style.userSelect = 'none';

                    // MAGIC MOUSE OVERRIDE HOOK: Clears the requirement for the Ctrl key
                    selectMenu.onmousedown = function(e) {
                        e.preventDefault(); // Blocks the default browser clear-all click action
                        
                        const scrollPos = this.scrollTop; // Save current list scroll position
                        const targetOption = e.target;
                        
                        if (targetOption && targetOption.tagName === 'OPTION') {
                            // Toggle highlight state cleanly with a normal mouse click
                            targetOption.selected = !targetOption.selected;
                        }
                        
                        this.focus();
                        setTimeout(() => { this.scrollTop = scrollPos; }, 0); // Freeze scroll bar position
                    };
                }

                // Add dynamic styling layers to selection row items if present
                if (selectMenu) {
                    Array.from(selectMenu.options).forEach(opt => {
                        opt.style.padding = '6px 8px';
                        opt.style.borderRadius = '4px';
                        opt.style.cursor = 'pointer';
                        opt.style.marginBottom = '2px';
                    });
                }
            }, 250);

            // Helper function to reliably scrape exactly which rows are highlighted
            function getSelectedUserIDs() {
                const selectMenu = document.getElementById('admin-target-dropdown');
                if (!selectMenu) return [];
                return Array.from(selectMenu.selectedOptions).map(opt => opt.value).filter(val => val !== "");
            }

            // Automate button click interceptors to run loops for every selected user
            const bindAction = (btnId, emitName, textInputId, payloadBuilder) => {
                const btn = document.querySelector('button[onclick^="' + btnId + '"]');
                if (btn && !btn.hasAttribute('data-action-hooked')) {
                    btn.setAttribute('data-action-hooked', 'true');
                    btn.removeAttribute('onclick');
                    btn.onclick = () => {
                        const targetIDs = getSelectedUserIDs();
                        if (!targetIDs.length) return alert("Please click and select at least one user first!");

                        let textVal = textInputId ? document.getElementById(textInputId).value.trim() : "";
                        if (textInputId && !textVal) return alert("Required text field is empty!");

                        targetIDs.forEach(id => socket.emit(emitName, payloadBuilder(id, textVal)));
                        if (textInputId) document.getElementById(textInputId).value = "";
                    };
                }
            };

            setInterval(() => {
                bindAction('executeKick', 'admin kick', null, (id) => id);
                bindAction('executeRename', 'admin rename', 'rename-input', (id, txt) => ({id: id, name: txt}));
                bindAction('executeProvideAdmin', 'admin command provide privileges', null, (id) => ({targetId: id}));
                bindAction('executeRevokeAdmin', 'admin command revoke privileges', null, (id) => ({targetId: id}));
                bindAction('dispatchInlineTimeout', 'admin command apply timeout', null, (id) => {
                    let h = parseInt(document.getElementById('to-hr').value)||0, m = parseInt(document.getElementById('to-min').value)||0, s = parseInt(document.getElementById('to-sec').value)||0;
                    return { targetId: id, durationMs: ((h*3600)+(m*60)+s)*1000 };
                });
                bindAction('dispatchInlineRevoke', 'admin command revoke timeout', null, (id) => ({targetId: id}));
                bindAction('dispatchInlinePrivateAlert', 'admin private announce dispatch', 'pa-inline-message', (id, txt) => ({
                    targetId: id, message: txt, subject: document.getElementById('pa-inline-subject').value.trim(), color: document.getElementById('pa-inline-color').value.trim()
                }));
            }, 500);
        })();
    `);
});

const multiSelectListenHookDef = http.listen;
http.listen = function(...args) {
    const originalSend = express.response.send;
    express.response.send = function(html) {
        if (typeof html === 'string' && html.includes('</head>')) {
            html = html.replace('</head>', '<script src="/multi-select-infrastructure-patch.js" defer></script></head>');
        }
        return originalSend.call(this, html);
    };
    return multiSelectListenHookDef.apply(this, args);
};



http.listen(3000, '0.0.0.0', () => { console.log('LNC Engine Active!'); });


