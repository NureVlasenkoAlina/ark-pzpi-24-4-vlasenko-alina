// Черга вихідних подій: без зв’язку вони накопичуються й надсилаються після його відновлення
function createOutbox(store, limit) {
  let items = store.read([]);
  let isDraining = false;

  function save(newItems) {
    items = newItems;
    store.write(items);
  }

  return {
    size: () => items.length,
    // Нова версія події замінює ще не надіслану з тим самим ідентифікатором
    add(item) {
      save([...items.filter((other) => other.id !== item.id), item].slice(-limit));
    },
    // Подія видаляється лише після того, як брокер підтвердив її отримання
    async drain(send) {
      if (isDraining) return;
      isDraining = true;
      try {
        while (items.length) {
          const [next] = items;
          await send(next);
          save(items.filter((item) => item !== next));
        }
      } finally {
        isDraining = false;
      }
    },
    clear() {
      items = [];
      store.remove();
    }
  };
}

module.exports = { createOutbox };
