const tallyButton = document.querySelector('#tally-action');
let lunchLogged = false;
tallyButton.addEventListener('click', () => {
  lunchLogged = !lunchLogged;
  document.querySelector('#budget-left').innerHTML = lunchLogged ? '$281<span>.50</span>' : '$293<span>.50</span>';
  document.querySelector('#budget-copy').textContent = lunchLogged ? '$18.50 of $300 spent' : '$6.50 of $300 spent';
  document.querySelector('#budget-progress').style.width = lunchLogged ? '6.17%' : '2.17%';
  tallyButton.textContent = lunchLogged ? '↶ Undo lunch' : '+ Log a $12 lunch';
});
const notesTab = document.querySelector('#notes-tab');
const enhancedTab = document.querySelector('#enhanced-tab');
const mochiContent = document.querySelector('#mochi-content');
function setMochi(enhanced) {
  notesTab.classList.toggle('active', !enhanced);
  enhancedTab.classList.toggle('active', enhanced);
  mochiContent.innerHTML = enhanced
    ? '<p class="doc-heading">Learning notes ✧</p><p>Start with the problem and look for patterns in the material.</p><p>Keep a list of questions to revisit during the next session.</p><p>↗ Based on your notes and a sample transcript</p>'
    : '<p class="doc-heading">A few things to remember</p><p>• Start with the problem, then look for patterns.</p><p>• Write down questions as they come up.</p><p>• Come back to the parts that need more thought.</p>';
}
notesTab.addEventListener('click', () => setMochi(false));
enhancedTab.addEventListener('click', () => setMochi(true));
const voteButton = document.querySelector('#vote-button');
voteButton.addEventListener('click', () => {
  const voted = voteButton.getAttribute('aria-pressed') !== 'true';
  voteButton.setAttribute('aria-pressed', String(voted));
  voteButton.innerHTML = voted ? '♥ &nbsp; Loved <span id="vote-count">3</span>' : '♡ &nbsp; Love it <span id="vote-count">2</span>';
  document.querySelector('#activity-text').textContent = voted ? 'You loved Table lamp' : 'Maya saved Table lamp';
});
