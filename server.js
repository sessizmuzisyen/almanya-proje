const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const DATA_FILE = path.join(__dirname, 'notes.json');
const PEOPLE = ['Sonat', 'Ebru', 'Barış'];

function loadNotes() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Error reading notes file:', err.message);
  }
  const empty = {};
  PEOPLE.forEach(p => { empty[p] = []; });
  return empty;
}

function saveNotes(notes) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(notes, null, 2), 'utf8');
}

let notes = loadNotes();
let onlineCount = 0;

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  onlineCount++;
  io.emit('onlineCount', onlineCount);

  socket.emit('allNotes', notes);

  socket.on('addNote', ({ person, text }) => {
    if (!PEOPLE.includes(person) || !text || typeof text !== 'string') return;
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > 1000) return;

    const note = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      text: trimmed,
      date: new Date().toLocaleString('tr-TR')
    };
    notes[person].push(note);
    saveNotes(notes);
    io.emit('noteAdded', { person, note });
  });

  socket.on('deleteNote', ({ person, noteId }) => {
    if (!PEOPLE.includes(person)) return;
    const idx = notes[person].findIndex(n => n.id === noteId);
    if (idx === -1) return;
    notes[person].splice(idx, 1);
    saveNotes(notes);
    io.emit('noteDeleted', { person, noteId });
  });

  socket.on('disconnect', () => {
    onlineCount--;
    io.emit('onlineCount', onlineCount);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
