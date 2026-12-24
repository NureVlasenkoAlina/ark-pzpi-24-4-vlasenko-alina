// Запити для mongosh. Спочатку виконайте npm run seed
const hh = db.getSiblingDB('homeharmony');
const show = (title, value) => { print(`\n=== ${title}`); printjson(value); };

// Перегляд однієї колекції
show('Усі пристрої', hh.devices.find({}, { _id: 0, name: 1, powerW: 1 }).toArray());
// Фільтр за однією умовою
show('Пристрої потужніші за 100 Вт', hh.devices.find({ powerW: { $gt: 100 } }).toArray());
// Фільтр за кількома умовами
show('Увімкнені правила комфорту після 08:00',
  hh.rules.find({ enabled: true, ruleClass: 2, from: { $gte: '08:00' } }).toArray());
// Кілька колекцій
show('Правила з пристроєм та автором', hh.rules.aggregate([
  { $lookup: { from: 'devices', localField: 'deviceId', foreignField: '_id', as: 'device' } },
  { $lookup: { from: 'users', localField: 'authorId', foreignField: '_id', as: 'author' } },
  { $unwind: '$device' }, { $unwind: '$author' },
  { $project: { _id: 0, name: 1, device: '$device.name', author: '$author.name', priority: 1 } }
]).toArray());

// Додавання
const house = hh.houses.findOne({ name: 'Навчальний будинок 1' });
show('Додавання', hh.devices.insertOne({ houseId: house._id, name: 'Штори', type: 'curtains', powerW: 25 }));
// Оновлення за умовою
show('Оновлення за умовою', hh.devices.updateOne({ name: 'Штори' }, { $set: { powerW: 30 } }));
// Оновлення без умови (усі документи)
show('Оновлення без умови', hh.rules.updateMany({}, { $currentDate: { updatedAt: true } }));
// Видалення
show('Видалення', hh.devices.deleteOne({ name: 'Штори' }));

// Пошук за частиною назви
show('Пошук «обігр»', hh.rules.find({ name: /обігр/i }).toArray());
// Агрегація
show('Сумарна потужність за будинками', hh.devices.aggregate([
  { $group: { _id: '$houseId', totalW: { $sum: '$powerW' }, devices: { $sum: 1 } } },
  { $lookup: { from: 'houses', localField: '_id', foreignField: '_id', as: 'house' } },
  { $unwind: '$house' },
  { $project: { _id: 0, house: '$house.name', totalW: 1, devices: 1, limitW: '$house.maxPowerW' } }
]).toArray());
// Геозапит
show('Будинки в радіусі 2 км', hh.houses.find({ location: { $near: {
  $geometry: { type: 'Point', coordinates: [36.2272, 50.015] }, $maxDistance: 2000 } } }).toArray());
