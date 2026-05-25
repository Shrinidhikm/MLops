const socket = io();

const joinPanel = document.getElementById('joinPanel');
const chatPanel = document.getElementById('chatPanel');
const joinBtn = document.getElementById('joinBtn');
const usernameInput = document.getElementById('usernameInput');
const roomInput = document.getElementById('roomInput');
const chatRoomTitle = document.getElementById('chatRoomTitle');
const currentRoom = document.getElementById('currentRoom');
const userList = document.getElementById('userList');
const messages = document.getElementById('messages');
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const typingStatus = document.getElementById('typingStatus');

let typingTimeout;
let typingActive = false;

joinBtn.addEventListener('click', () => {
  const username = usernameInput.value.trim();
  const room = roomInput.value.trim() || 'Lobby';
  if (!username) {
    usernameInput.focus();
    return;
  }
  socket.emit('joinRoom', { username, room });
  chatRoomTitle.textContent = `#${room}`;
  currentRoom.textContent = `Room: ${room}`;
  joinPanel.classList.add('hidden');
  chatPanel.classList.remove('hidden');
});

messageForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit('sendMessage', text);
  messageInput.value = '';
  socket.emit('typing', false);
  typingActive = false;
});

messageInput.addEventListener('input', () => {
  const isTyping = messageInput.value.trim().length > 0;
  if (typingActive !== isTyping) {
    socket.emit('typing', isTyping);
    typingActive = isTyping;
  }
  clearTimeout(typingTimeout);
  if (isTyping) {
    typingTimeout = setTimeout(() => {
      socket.emit('typing', false);
      typingActive = false;
    }, 1200);
  }
});

socket.on('message', (message) => {
  const div = document.createElement('div');
  div.classList.add('message');
  if (!message.isChat) {
    div.classList.add('system');
  }
  div.innerHTML = `
    <div class="meta"><span>${message.user}</span><span>${message.time}</span></div>
    <div class="text">${escapeHtml(message.text)}</div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
});

socket.on('roomData', ({ room, users }) => {
  currentRoom.textContent = `Room: ${room}`;
  chatRoomTitle.textContent = `#${room}`;
  userList.innerHTML = '';
  users.forEach((user) => {
    const span = document.createElement('span');
    span.className = 'user-chip';
    span.textContent = user;
    userList.appendChild(span);
  });
});

socket.on('typing', ({ username, isTyping }) => {
  typingStatus.textContent = isTyping ? `${username} is typing...` : '';
});

function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
