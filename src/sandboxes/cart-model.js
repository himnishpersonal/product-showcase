export const catalog = [
  { id:'sofa', name:'Living room sofa', store:'Furniture', image:'/assets/sofa.jpg', price:159900 },
  { id:'kettle', name:'Stagg electric kettle', store:'Fellow', image:'/assets/cartparty/kettle.png', price:17995 },
  { id:'chemex', name:'Six cup coffee maker', store:'Chemex', image:'/assets/cartparty/chemex.jpg', price:4950 },
  { id:'pan', name:'Stainless fry pan', store:'All-Clad', image:'/assets/cartparty/pan.jpg', price:15999 },
];
export const people = ['Himnish', 'Maya', 'Theo'];
export const votes = [['love','♡ Love'], ['favorite','☆ Favorite'], ['pass','− Pass']];
export const storageKey = 'portfolio-cartparty-v2';
export function initialBoard() {
  return { saved:['sofa'], products:Object.fromEntries(catalog.map(item => [item.id, { price:item.price, history:[item.price], comments:[], votes:item.id === 'sofa' ? { Maya:'love' } : {} }])), activity:[{ id:'initial', actor:'Maya', text:'loved Living room sofa' }, { id:'initial-2', actor:'Theo', text:'saved Living room sofa' }] };
}
export function loadBoard() { try { return JSON.parse(localStorage.getItem(storageKey)) || initialBoard(); } catch { return initialBoard(); } }
export function addActivity(board, actor, text) { board.activity = [{ id:crypto.randomUUID(), actor, text }, ...board.activity].slice(0, 35); }

export async function updateBoard(operation) {
  const update = () => {
    const next = loadBoard();
    if (operation(next) === false) return next;
    localStorage.setItem(storageKey, JSON.stringify(next));
    return next;
  };
  return navigator.locks ? navigator.locks.request(storageKey, update) : update();
}
