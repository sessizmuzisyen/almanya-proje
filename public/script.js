const socket = io();

let allNotes = {};
let currentPerson = null;

const cardsEl = document.getElementById('cards');
const notesPanel = document.getElementById('notesPanel');
const panelTitle = document.getElementById('panelTitle');
const noteInput = document.getElementById('noteInput');
const notesList = document.getElementById('notesList');
const emptyMsg = document.getElementById('emptyMsg');
const onlineCountEl = document.getElementById('onlineCount');

// Socket events
socket.on('allNotes', (notes) => {
  allNotes = notes;
  updateCounts();
  if (currentPerson) {
    renderNotes(currentPerson);
  }
});

socket.on('noteAdded', ({ person, note }) => {
  if (!allNotes[person]) allNotes[person] = [];
  allNotes[person].push(note);
  updateCounts();
  if (currentPerson === person) {
    renderNotes(person);
  }
});

socket.on('noteDeleted', ({ person, noteId }) => {
  if (!allNotes[person]) return;
  allNotes[person] = allNotes[person].filter(n => n.id !== noteId);
  updateCounts();
  if (currentPerson === person) {
    renderNotes(person);
  }
});

socket.on('onlineCount', (count) => {
  onlineCountEl.textContent = count;
});

// UI functions
function selectPerson(person) {
  currentPerson = person;
  cardsEl.style.display = 'none';
  notesPanel.classList.add('active');
  panelTitle.textContent = person + ' - Notlar';
  noteInput.value = '';
  renderNotes(person);
  noteInput.focus();
}

function goBack() {
  currentPerson = null;
  notesPanel.classList.remove('active');
  cardsEl.style.display = 'grid';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderNotes(person) {
  const notes = allNotes[person] || [];
  notesList.innerHTML = '';

  if (notes.length === 0) {
    emptyMsg.classList.add('visible');
  } else {
    emptyMsg.classList.remove('visible');
    // Show newest first
    for (let i = notes.length - 1; i >= 0; i--) {
      const note = notes[i];
      const li = document.createElement('li');
      li.innerHTML =
        '<div class="note-content">' +
          '<div class="note-text">' + escapeHtml(note.text) + '</div>' +
          '<div class="note-date">' + escapeHtml(note.date) + '</div>' +
        '</div>' +
        '<button class="delete-btn" onclick="deleteNote(\'' + person + '\', \'' + note.id + '\')" title="Sil">&times;</button>';
      notesList.appendChild(li);
    }
  }
}

function updateCounts() {
  ['Sonat', 'Ebru', 'Barış'].forEach(person => {
    const el = document.getElementById('count-' + person);
    if (el) {
      const count = (allNotes[person] || []).length;
      el.textContent = count + ' not';
    }
  });
}

function addNote() {
  const text = noteInput.value.trim();
  if (!text || !currentPerson) return;
  socket.emit('addNote', { person: currentPerson, text: text });
  noteInput.value = '';
  noteInput.focus();
}

function deleteNote(person, noteId) {
  socket.emit('deleteNote', { person: person, noteId: noteId });
}

// Enter key to save
noteInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    addNote();
  }
});
