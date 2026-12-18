const btn = document.getElementById('testBtn');
const message = document.getElementById('message');

btn.addEventListener('click', () => {
  message.textContent = 'JavaScript works!';
});