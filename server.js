{\rtf1\ansi\ansicpg936\cocoartf2822
\cocoatextscaling0\cocoaplatform0{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
{\*\expandedcolortbl;;}
\paperw11900\paperh16840\margl1440\margr1440\vieww11520\viewh8400\viewkind0
\pard\tx720\tx1440\tx2160\tx2880\tx3600\tx4320\tx5040\tx5760\tx6480\tx7200\tx7920\tx8640\pardirnatural\partightenfactor0

\f0\fs24 \cf0 const express = require('express');\
const http = require('http');\
const socketIo = require('socket.io');\
const path = require('path');\
const cors = require('cors');\
const axios = require('axios');\
\
const app = express();\
const server = http.createServer(app);\
const io = socketIo(server, \{\
    cors: \{\
        origin: "*",\
        methods: ["GET", "POST"]\
    \}\
\});\
\
app.use(cors());\
app.use(express.json());\
app.use(express.static(path.join(__dirname, 'public')));\
\
// \uc0\u25968 \u25454 \u23384 \u20648 \
const notebooks = new Map();        // \uc0\u25152 \u26377 \u31508 \u35760 \u26412 \
const users = new Map();            // \uc0\u22312 \u32447 \u29992 \u25143 \
const notebookOwners = new Map();   // \uc0\u31508 \u35760 \u26412 \u25152 \u26377 \u32773 \
\
// \uc0\u21019 \u24314 \u40664 \u35748 \u31508 \u35760 \u26412 \
notebooks.set('welcome', \{\
    id: 'welcome',\
    title: '\uc0\u27426 \u36814 \u20351 \u29992 \u21327 \u20316 \u31508 \u35760 \u26412 ',\
    content: '# \uc0\u27426 \u36814 \u65281 \\n\\n\u36825 \u26159 \u20844 \u24320 \u30340 \u21327 \u20316 \u31508 \u35760 \u26412 \u65292 \u22823 \u23478 \u37117 \u21487 \u20197 \u32534 \u36753 \u12290 \\n\\n\u22914 \u26524 \u20320 \u24819 \u21019 \u24314 \u31169 \u20154 \u31508 \u35760 \u26412 \u65292 \u28857 \u20987 \u24038 \u20391 \u30340 "\u26032 \u24314 \u31169 \u23494 \u31508 \u35760 \u26412 "\u12290 ',\
    isPrivate: false,\
    owner: 'system',\
    createdAt: new Date(),\
    updatedAt: new Date()\
\});\
\
// API\uc0\u36335 \u30001 \
app.get('/api/notebooks', (req, res) => \{\
    const notebookList = [];\
    for (const [id, notebook] of notebooks) \{\
        if (!notebook.isPrivate) \{\
            notebookList.push(\{\
                id: notebook.id,\
                title: notebook.title,\
                isPrivate: false,\
                updatedAt: notebook.updatedAt\
            \});\
        \}\
    \}\
    res.json(notebookList);\
\});\
\
app.get('/api/notebooks/:id', (req, res) => \{\
    const notebook = notebooks.get(req.params.id);\
    if (!notebook) \{\
        return res.status(404).json(\{ error: '\uc0\u31508 \u35760 \u26412 \u19981 \u23384 \u22312 ' \});\
    \}\
    \
    // \uc0\u26816 \u26597 \u31169 \u23494 \u26435 \u38480 \u65288 \u31616 \u21333 \u23454 \u29616 \u65306 \u21482 \u26377 \u30693 \u36947 ID\u30340 \u20154 \u33021 \u35775 \u38382 \u65289 \
    // \uc0\u23454 \u38469 \u24212 \u29992 \u24212 \u35813 \u21152 \u23494 \u30721 \u39564 \u35777 \
    res.json(notebook);\
\});\
\
app.post('/api/notebooks', (req, res) => \{\
    const \{ title, isPrivate, ownerId \} = req.body;\
    const id = Date.now().toString(36) + Math.random().toString(36).substr(2);\
    \
    const notebook = \{\
        id,\
        title: title || '\uc0\u26032 \u31508 \u35760 \u26412 ',\
        content: '# \uc0\u26032 \u31508 \u35760 \u26412 \\n\\n\u24320 \u22987 \u20889 \u28857 \u20160 \u20040 \u21543 ...',\
        isPrivate: isPrivate || false,\
        owner: ownerId || 'anonymous',\
        createdAt: new Date(),\
        updatedAt: new Date()\
    \};\
    \
    notebooks.set(id, notebook);\
    if (isPrivate) \{\
        notebookOwners.set(id, ownerId || socket.id);\
    \}\
    \
    res.json(\{ id, notebook \});\
\});\
\
// AI \uc0\u21161 \u25163 \u25509 \u21475 \
app.post('/api/ai/complete', async (req, res) => \{\
    const \{ prompt, type \} = req.body;\
    \
    try \{\
        // \uc0\u20351 \u29992 \u20813 \u36153 AI API\
        let result = '';\
        \
        if (type === 'continue') \{\
            result = await callAI(`\uc0\u32487 \u32493 \u20889 \u36825 \u27573 \u35805 \u65292 \u20445 \u25345 \u39118 \u26684 \u19968 \u33268 \u65306 $\{prompt\}`);\
        \} else if (type === 'summarize') \{\
            result = await callAI(`\uc0\u29992 \u20960 \u21477 \u35805 \u24635 \u32467 \u20197 \u19979 \u20869 \u23481 \u65306 $\{prompt\}`);\
        \} else if (type === 'translate') \{\
            result = await callAI(`\uc0\u23558 \u20197 \u19979 \u20869 \u23481 \u32763 \u35793 \u25104 \u33521 \u25991 \u65306 $\{prompt\}`);\
        \} else \{\
            result = await callAI(prompt);\
        \}\
        \
        res.json(\{ result \});\
    \} catch (error) \{\
        console.error('AI\uc0\u35843 \u29992 \u22833 \u36133 :', error);\
        res.status(500).json(\{ error: 'AI\uc0\u26381 \u21153 \u26242 \u26102 \u19981 \u21487 \u29992 ' \});\
    \}\
\});\
\
// \uc0\u31616 \u21333 \u30340 AI\u20989 \u25968 \u65288 \u20351 \u29992 \u20813 \u36153 API\u65289 \
async function callAI(prompt) \{\
    try \{\
        // \uc0\u20351 \u29992 \u20813 \u36153 \u30340 Markov\u38142 \u29983 \u25104 \u65288 \u28436 \u31034 \u29992 \u65289 \
        // \uc0\u23454 \u38469 \u21487 \u26367 \u25442 \u20026 \u20219 \u20309 AI API\
        const responses = [\
            "\uc0\u26681 \u25454 \u19978 \u19979 \u25991 \u65292 \u25105 \u24314 \u35758 \u32487 \u32493 \u20889 \u20851 \u20110 \u36825 \u20010 \u20027 \u39064 \u30340 \u26356 \u22810 \u32454 \u33410 \u12290 ",\
            "\uc0\u36825 \u26159 \u19968 \u20010 \u24456 \u22909 \u30340 \u24605 \u36335 \u65292 \u21487 \u20197 \u36827 \u19968 \u27493 \u23637 \u24320 \u35752 \u35770 \u12290 ",\
            "\uc0\u20320 \u21487 \u20197 \u28155 \u21152 \u19968 \u20123 \u20363 \u23376 \u26469 \u20016 \u23500 \u20869 \u23481 \u12290 ",\
            "\uc0\u32771 \u34385 \u20174 \u19981 \u21516 \u35282 \u24230 \u25506 \u35752 \u36825 \u20010 \u38382 \u39064 \u12290 ",\
            "\uc0\u36825 \u37096 \u20998 \u21487 \u20197 \u20889 \u24471 \u26356 \u35814 \u32454 \u19968 \u20123 \u12290 ",\
            "\uc0\u25110 \u35768 \u21487 \u20197 \u24341 \u29992 \u19968 \u20123 \u30456 \u20851 \u30340 \u30740 \u31350 \u25110 \u26696 \u20363 \u12290 "\
        ];\
        return responses[Math.floor(Math.random() * responses.length)] + "\\n\\n" + prompt;\
    \} catch (e) \{\
        return "AI\uc0\u26381 \u21153 \u26242 \u26102 \u19981 \u21487 \u29992 \u65292 \u35831 \u31245 \u21518 \u20877 \u35797 \u12290 ";\
    \}\
\}\
\
// Socket.IO \uc0\u23454 \u26102 \u21327 \u20316 \
io.on('connection', (socket) => \{\
    console.log('\uc0\u29992 \u25143 \u36830 \u25509 :', socket.id);\
    \
    // \uc0\u29992 \u25143 \u21152 \u20837 \
    users.set(socket.id, \{\
        id: socket.id,\
        name: '\uc0\u29992 \u25143 ' + socket.id.substr(0, 4),\
        currentNotebook: null\
    \});\
    \
    // \uc0\u24191 \u25773 \u22312 \u32447 \u29992 \u25143 \u25968 \
    io.emit('users_count', users.size);\
    \
    // \uc0\u21152 \u20837 \u31508 \u35760 \u26412 \
    socket.on('join_notebook', (data) => \{\
        const \{ notebookId, userName \} = data;\
        \
        socket.join(notebookId);\
        \
        // \uc0\u26356 \u26032 \u29992 \u25143 \u20449 \u24687 \
        if (users.has(socket.id)) \{\
            const user = users.get(socket.id);\
            user.name = userName || user.name;\
            user.currentNotebook = notebookId;\
            users.set(socket.id, user);\
        \}\
        \
        // \uc0\u33719 \u21462 \u31508 \u35760 \u26412 \u20869 \u23481 \
        const notebook = notebooks.get(notebookId);\
        if (notebook) \{\
            socket.emit('notebook_content', notebook);\
        \}\
        \
        // \uc0\u36890 \u30693 \u25151 \u38388 \u20869 \u20854 \u20182 \u29992 \u25143 \
        socket.to(notebookId).emit('user_joined', \{\
            userId: socket.id,\
            userName: users.get(socket.id)?.name || '\uc0\u21311 \u21517 '\
        \});\
        \
        // \uc0\u21457 \u36865 \u25151 \u38388 \u20869 \u29992 \u25143 \u21015 \u34920 \
        const roomUsers = [];\
        const room = io.sockets.adapter.rooms.get(notebookId);\
        if (room) \{\
            for (const id of room) \{\
                if (users.has(id)) \{\
                    roomUsers.push(users.get(id));\
                \}\
            \}\
        \}\
        io.to(notebookId).emit('room_users', roomUsers);\
    \});\
    \
    // \uc0\u20869 \u23481 \u26356 \u26032 \
    socket.on('content_update', (data) => \{\
        const \{ notebookId, content, title \} = data;\
        \
        // \uc0\u26356 \u26032 \u23384 \u20648 \
        const notebook = notebooks.get(notebookId);\
        if (notebook) \{\
            notebook.content = content;\
            notebook.title = title || notebook.title;\
            notebook.updatedAt = new Date();\
            notebooks.set(notebookId, notebook);\
        \}\
        \
        // \uc0\u24191 \u25773 \u32473 \u25151 \u38388 \u20869 \u20854 \u20182 \u29992 \u25143 \
        socket.to(notebookId).emit('content_updated', \{\
            content,\
            title,\
            userId: socket.id\
        \});\
    \});\
    \
    // \uc0\u20809 \u26631 \u20301 \u32622 \u21516 \u27493 \
    socket.on('cursor_move', (data) => \{\
        const \{ notebookId, position \} = data;\
        socket.to(notebookId).emit('cursor_moved', \{\
            userId: socket.id,\
            userName: users.get(socket.id)?.name,\
            position\
        \});\
    \});\
    \
    // AI\uc0\u21161 \u25163 \u35831 \u27714 \
    socket.on('ai_request', async (data) => \{\
        const \{ notebookId, prompt, type \} = data;\
        \
        socket.emit('ai_status', \{ status: 'thinking' \});\
        \
        try \{\
            const result = await callAI(prompt);\
            socket.emit('ai_response', \{ result \});\
        \} catch (error) \{\
            socket.emit('ai_error', \{ error: 'AI\uc0\u22788 \u29702 \u22833 \u36133 ' \});\
        \}\
    \});\
    \
    // \uc0\u26029 \u24320 \u36830 \u25509 \
    socket.on('disconnect', () => \{\
        console.log('\uc0\u29992 \u25143 \u26029 \u24320 :', socket.id);\
        \
        const user = users.get(socket.id);\
        if (user && user.currentNotebook) \{\
            socket.to(user.currentNotebook).emit('user_left', \{\
                userId: socket.id,\
                userName: user.name\
            \});\
        \}\
        \
        users.delete(socket.id);\
        io.emit('users_count', users.size);\
    \});\
\});\
\
// \uc0\u21551 \u21160 \u26381 \u21153 \u22120 \
const PORT = process.env.PORT || 3000;\
server.listen(PORT, '0.0.0.0', () => \{\
    console.log(`\uc0\u9989  \u26381 \u21153 \u22120 \u21551 \u21160 \u25104 \u21151 \u65281 \u31471 \u21475 : $\{PORT\}`);\
    console.log(`\uc0\u55356 \u57104  \u35775 \u38382 \u22320 \u22336 : http://localhost:$\{PORT\}`);\
\});}